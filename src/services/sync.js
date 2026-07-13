import { supabase } from './supabase'

let syncTimer = null
let syncing = false
let pendingSync = null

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
        user_id: userId,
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

  const { data: serverLists, error: listsErr } = await supabase
    .from('lists')
    .select('*')
    .eq('user_id', userId)

  if (listsErr) {
    console.warn('Sparrow sync: pull lists failed', listsErr.message)
    return null
  }

  const { data: serverItems, error: itemsErr } = await supabase
    .from('items')
    .select('*')
    .eq('user_id', userId)

  if (itemsErr) {
    console.warn('Sparrow sync: pull items failed', itemsErr.message)
    return null
  }

  return serverToState(serverLists || [], serverItems || [])
}

export async function pushToServer(state, userId) {
  if (!userId || !supabase) return

  if (syncing) {
    pendingSync = { state, userId }
    return
  }

  syncing = true
  try {
    const { lists, items } = stateToServer(state, userId)

    if (lists.length === 0) {
      await supabase.from('items').delete().eq('user_id', userId)
      await supabase.from('lists').delete().eq('user_id', userId)
      return
    }

    const listIds = lists.map(l => l.id)

    const { error: delItemsErr } = await supabase
      .from('items')
      .delete()
      .eq('user_id', userId)
      .not('list_id', 'in', listIds)

    if (delItemsErr) console.warn('Sparrow sync: stale items cleanup failed', delItemsErr.message)

    const { error: itemsErr } = await supabase
      .from('items')
      .upsert(items, { onConflict: 'id' })

    if (itemsErr) console.warn('Sparrow sync: items upsert failed', itemsErr.message)

    const { error: listsErr } = await supabase
      .from('lists')
      .upsert(lists, { onConflict: 'id' })

    if (listsErr) console.warn('Sparrow sync: lists upsert failed', listsErr.message)

  } catch (e) {
    console.warn('Sparrow sync: push failed', e.message)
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
