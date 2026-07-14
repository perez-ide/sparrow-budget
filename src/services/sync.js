import { supabase } from './supabase'
import { recordEdit, computeDiff } from './history'
import AsyncStorage from '@react-native-async-storage/async-storage'

const LAST_SYNCED_KEY = '@budgetlist:last_synced_at'
let syncTimer = null
let syncing = false
let pendingSync = null
let _onStatusChange = null

export function setSyncStatusCallback(fn) {
  _onStatusChange = fn
}

export async function loadLastSyncedAt() {
  try {
    return await AsyncStorage.getItem(LAST_SYNCED_KEY) || null
  } catch { return null }
}

export async function saveLastSyncedAt(date) {
  try { await AsyncStorage.setItem(LAST_SYNCED_KEY, date.toISOString()) } catch {}
}

function stateToServer(state, userId) {
  const lists = state.lists.map(l => ({
    id: l.id, user_id: userId, name: l.name, colour: l.colour,
    budget_ceiling: l.budgetCeiling, depth: l.depth, parent_id: l.parentId,
    created_at: l.createdAt, completed_at: l.completedAt,
    is_archived: l.isArchived, rollover_amount: l.rolloverAmount,
    period: l.period ? JSON.stringify(l.period) : null,
    period_status: l.periodStatus,
    feature_overrides: JSON.stringify(l.featureOverrides || {}),
    sub_list_ids: l.subListIds, updated_at: l.updated_at,
  }))

  const items = []
  for (const l of state.lists) {
    for (const item of l.items) {
      items.push({
        id: item.id, list_id: l.id, user_id: item.createdBy || userId,
        name: item.name, quantity: item.quantity, unit_price: item.unitPrice,
        checked: item.checked, item_order: item.order,
        created_at: item.createdAt, updated_at: item.updated_at,
      })
    }
  }

  return { lists, items }
}

function serverToState(serverLists, serverItems) {
  const lists = serverLists.map(l => ({
    id: l.id, name: l.name, colour: l.colour,
    budgetCeiling: l.budget_ceiling, depth: l.depth,
    parentId: l.parent_id, createdAt: l.created_at,
    completedAt: l.completed_at, isArchived: l.is_archived,
    rolloverAmount: l.rollover_amount,
    period: l.period ? (typeof l.period === 'string' ? JSON.parse(l.period) : l.period) : null,
    periodStatus: l.period_status,
    featureOverrides: l.feature_overrides
      ? (typeof l.feature_overrides === 'string' ? JSON.parse(l.feature_overrides) : l.feature_overrides)
      : { quantityField: null, subLists: null, splitCalculator: null, budgetHistory: null, budgetRollover: null },
    items: [], subListIds: l.sub_list_ids || [], updated_at: l.updated_at,
  }))

  for (const item of serverItems) {
    const list = lists.find(l => l.id === item.list_id)
    if (list) {
      list.items.push({
        id: item.id, name: item.name, quantity: item.quantity,
        unitPrice: item.unit_price, checked: item.checked,
        order: item.item_order, createdAt: item.created_at,
        createdBy: item.user_id, updated_at: item.updated_at,
      })
    }
  }

  return {
    schemaVersion: 3,
    settings: { globalDefaults: { quantityField: false, subLists: true, splitCalculator: false, budgetHistory: true, budgetRollover: true } },
    lists, undoStack: null,
  }
}

export async function pullFromServer(userId, lastSyncedAt) {
  if (!userId || !supabase) return null

  const { data: shares } = await supabase
    .from('list_shares').select('list_id').eq('shared_with_user_id', userId)

  const sharedListIds = (shares || []).map(s => s.list_id)
  const orFilter = `user_id.eq.${userId}${sharedListIds.length ? `,id.in.(${sharedListIds.join(',')})` : ''}`

  let query = supabase.from('lists').select('*').or(orFilter)
  if (lastSyncedAt) query = query.gt('updated_at', lastSyncedAt)

  const { data: serverLists, error: listsErr } = await query
  if (listsErr) { console.warn('Sparrow sync: pull lists failed', listsErr.message); return null }
  if (!serverLists?.length) return { lists: [] }

  const allListIds = serverLists.map(l => l.id)
  const { data: serverItems, error: itemsErr } = await supabase
    .from('items').select('*').in('list_id', allListIds)

  if (itemsErr) { console.warn('Sparrow sync: pull items failed', itemsErr.message); return null }

  const state = serverToState(serverLists, serverItems || [])
  return { lists: state.lists }
}

export async function pushToServer(state, userId, dispatch) {
  if (!userId || !supabase) return

  if (syncing) { pendingSync = { state, userId, dispatch }; return }

  syncing = true
  _onStatusChange?.('syncing')
  try {
    const lastSyncedAt = await loadLastSyncedAt()
    const { deletedListIds = [] } = state

    const dirtyLists = lastSyncedAt
      ? state.lists.filter(l => l.updated_at && l.updated_at > lastSyncedAt)
      : state.lists

    if (dirtyLists.length === 0 && deletedListIds.length === 0) {
      _onStatusChange?.('synced')
      return
    }

    for (const listId of deletedListIds) {
      await supabase.from('items').delete().eq('list_id', listId)
      await supabase.from('lists').delete().eq('id', listId)
    }

    for (const l of dirtyLists) {
      const { lists: listRows, items: itemRows } = stateToServer({ lists: [l] }, userId)

      if (itemRows.length > 0) {
        const ids = itemRows.map(i => i.id)
        const { error: delErr } = await supabase
          .from('items').delete().not('id', 'in', ids).eq('list_id', l.id)
        if (delErr) console.warn('Sparrow sync: stale items cleanup failed', delErr.message)

        const { error: upsertErr } = await supabase
          .from('items').upsert(itemRows, { onConflict: 'id' })
        if (upsertErr) { console.warn('Sparrow sync: items upsert failed', upsertErr.message); throw new Error(upsertErr.message) }
      } else {
        const { error: delErr } = await supabase
          .from('items').delete().eq('list_id', l.id)
        if (delErr) console.warn('Sparrow sync: item cleanup failed', delErr.message)
      }

      const { error: listErr } = await supabase
        .from('lists').upsert(listRows, { onConflict: 'id' })
      if (listErr) { console.warn('Sparrow sync: lists upsert failed', listErr.message); throw new Error(listErr.message) }

      const snapshotItems = l.items.map(i => ({
        id: i.id, name: i.name, quantity: i.quantity,
        unitPrice: i.unitPrice, checked: i.checked, order: i.order,
        createdBy: i.createdBy,
      }))
      const snapshot = {
        list: {
          name: l.name, colour: l.colour, budgetCeiling: l.budgetCeiling,
          isArchived: l.isArchived, rolloverAmount: l.rolloverAmount,
          period: l.period, periodStatus: l.periodStatus,
          featureOverrides: l.featureOverrides, subListIds: l.subListIds,
        },
        items: snapshotItems,
      }
      const { action, diff } = await computeDiff(l.id, snapshotItems)
      await recordEdit(l.id, userId, action, snapshot, diff)
    }

    await saveLastSyncedAt(new Date())
    dispatch?.({ type: 'CLEAR_DELETED_LIST_IDS' })
    _onStatusChange?.('synced')
  } catch (e) {
    console.warn('Sparrow sync: push failed', e.message)
    _onStatusChange?.('error', e.message)
  } finally {
    syncing = false
    const next = pendingSync
    pendingSync = null
    if (next) pushToServer(next.state, next.userId, next.dispatch)
  }
}

export function scheduleSync(state, userId, dispatch) {
  if (syncTimer) clearTimeout(syncTimer)
  if (syncing) { pendingSync = { state, userId, dispatch }; return }
  syncTimer = setTimeout(() => pushToServer(state, userId, dispatch), 2000)
}
