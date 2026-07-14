import { supabase } from './supabase'
import { recordEdit, computeDiff } from './history'

let syncTimer = null
let syncing = false
let pendingSync = null
let _onStatusChange = null

export function setSyncStatusCallback(fn) {
  _onStatusChange = fn
}

function stateToServer(state, userId) {
  const lists = state.lists.map(l => ({
    id: l.id,
    user_id: userId,
    name: l.name,
    colour: l.colour,
    budget_ceiling: l.budgetCeiling,
    depth: l.depth,
    parent_id: l.parentId,
    created_at: l.createdAt,
    completed_at: l.completedAt,
    is_archived: l.isArchived,
    rollover_amount: l.rolloverAmount,
    period: l.period ? JSON.stringify(l.period) : null,
    period_status: l.periodStatus,
    feature_overrides: JSON.stringify(l.featureOverrides || {}),
    sub_list_ids: l.subListIds,
  }))

  const items = []
  for (const l of state.lists) {
    for (const item of l.items) {
      items.push({
        id: item.id,
        list_id: l.id,
        user_id: item.createdBy || userId,
        name: item.name,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        checked: item.checked,
        item_order: item.order,
        created_at: item.createdAt,
      })
    }
  }

  return { lists, items }
}

function serverToState(serverLists, serverItems) {
  const lists = serverLists.map(l => ({
    id: l.id,
    name: l.name,
    colour: l.colour,
    budgetCeiling: l.budget_ceiling,
    depth: l.depth,
    parentId: l.parent_id,
    createdAt: l.created_at,
    completedAt: l.completed_at,
    isArchived: l.is_archived,
    rolloverAmount: l.rollover_amount,
    period: l.period ? (typeof l.period === 'string' ? JSON.parse(l.period) : l.period) : null,
    periodStatus: l.period_status,
    featureOverrides: l.feature_overrides
      ? (typeof l.feature_overrides === 'string' ? JSON.parse(l.feature_overrides) : l.feature_overrides)
      : { quantityField: null, subLists: null, splitCalculator: null, budgetHistory: null, budgetRollover: null },
    items: [],
    subListIds: l.sub_list_ids || [],
  }))

  for (const item of serverItems) {
    const list = lists.find(l => l.id === item.list_id)
    if (list) {
      list.items.push({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unit_price,
        checked: item.checked,
        order: item.item_order,
        createdAt: item.created_at,
        createdBy: item.user_id,
      })
    }
  }

  return {
    schemaVersion: 3,
    settings: { globalDefaults: { quantityField: false, subLists: true, splitCalculator: false, budgetHistory: true, budgetRollover: true } },
    lists,
    undoStack: null,
  }
}

export async function pullFromServer(userId) {
  if (!userId || !supabase) return null

  const { data: shares } = await supabase
    .from('list_shares')
    .select('list_id')
    .eq('shared_with_user_id', userId)

  const sharedListIds = (shares || []).map(s => s.list_id)

  const { data: serverLists, error: listsErr } = await supabase
    .from('lists')
    .select('*')
    .or(`user_id.eq.${userId}${sharedListIds.length ? `,id.in.(${sharedListIds.join(',')})` : ''}`)

  if (listsErr) {
    console.warn('Sparrow sync: pull lists failed', listsErr.message)
    return null
  }

  const allListIds = (serverLists || []).map(l => l.id)
  if (allListIds.length === 0) {
    return serverToState([], [])
  }

  const { data: serverItems, error: itemsErr } = await supabase
    .from('items')
    .select('*')
    .in('list_id', allListIds)

  if (itemsErr) {
    console.warn('Sparrow sync: pull items failed', itemsErr.message)
    return null
  }

  return serverToState(serverLists || [], serverItems || [])
}

function mergeLocalWithServer(localState, serverState) {
  const serverLists = serverState?.lists || []
  const localLists = localState?.lists || []

  const mergedMap = new Map()

  for (const sl of serverLists) {
    const itemMap = new Map()
    for (const item of (sl.items || [])) itemMap.set(item.id, { ...item })
    mergedMap.set(sl.id, { ...sl, items: itemMap })
  }

  for (const ll of localLists) {
    const existing = mergedMap.get(ll.id)
    if (existing) {
      for (const item of (ll.items || [])) {
        existing.items.set(item.id, { ...item })
      }
      for (const k of Object.keys(ll)) {
        if (k !== 'items') existing[k] = ll[k]
      }
    } else {
      const itemMap = new Map()
      for (const item of (ll.items || [])) itemMap.set(item.id, { ...item })
      mergedMap.set(ll.id, { ...ll, items: itemMap })
    }
  }

  const lists = []
  for (const l of mergedMap.values()) {
    lists.push({ ...l, items: Array.from(l.items.values()) })
  }

  return { lists, settings: serverState?.settings || {} }
}

export async function pushToServer(state, userId) {
  if (!userId || !supabase) return

  if (syncing) {
    pendingSync = { state, userId }
    return
  }

  syncing = true
  _onStatusChange?.('syncing')
  try {
    const serverState = await pullFromServer(userId)
    const merged = serverState ? mergeLocalWithServer(state, serverState) : state
    const { lists, items } = stateToServer(merged, userId)

    if (lists.length === 0) {
      const { data: ownedListIds } = await supabase
        .from('lists')
        .select('id')
        .eq('user_id', userId)
      if (ownedListIds && ownedListIds.length > 0) {
        const ids = ownedListIds.map(l => l.id)
        await supabase.from('items').delete().in('list_id', ids)
        await supabase.from('lists').delete().in('id', ids)
      }
      _onStatusChange?.('synced')
      return
    }

    const listIds = lists.map(l => l.id)

    const { error: delItemsErr } = await supabase
      .from('items')
      .delete()
      .not('id', 'in', items.map(i => i.id))
      .in('list_id', listIds)

    if (delItemsErr) console.warn('Sparrow sync: stale items cleanup failed', delItemsErr.message)

    const { error: itemsErr } = await supabase
      .from('items')
      .upsert(items, { onConflict: 'id' })

    if (itemsErr) {
      console.warn('Sparrow sync: items upsert failed', itemsErr.message)
      throw new Error(itemsErr.message)
    }

    const { error: listsErr } = await supabase
      .from('lists')
      .upsert(lists, { onConflict: 'id' })

    if (listsErr) {
      console.warn('Sparrow sync: lists upsert failed', listsErr.message)
      throw new Error(listsErr.message)
    }

    for (const l of state.lists) {
      const items = l.items.map(i => ({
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
        items,
      }
      const { action, diff } = await computeDiff(l.id, items)
      await recordEdit(l.id, userId, action, snapshot, diff)
    }

    _onStatusChange?.('synced')
  } catch (e) {
    console.warn('Sparrow sync: push failed', e.message)
    _onStatusChange?.('error', e.message)
  } finally {
    syncing = false
    const next = pendingSync
    pendingSync = null
    if (next) {
      pushToServer(next.state, next.userId)
    }
  }
}

export function scheduleSync(state, userId) {
  if (syncTimer) clearTimeout(syncTimer)
  if (syncing) {
    pendingSync = { state, userId }
    return
  }
  syncTimer = setTimeout(() => {
    pushToServer(state, userId)
  }, 2000)
}
