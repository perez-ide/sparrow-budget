const spendCache = new Map()

function getCacheKey(listId, lists) {
  let hash = listId
  for (const l of lists) {
    hash += `|${l.id}:${l.items.length}:${l.subListIds.length}:${l.budgetCeiling || 0}`
  }
  return hash
}

export function computeTotalSpent(listId, allLists) {
  const key = `spend:${getCacheKey(listId, allLists)}`
  if (spendCache.has(key)) return spendCache.get(key)

  const list = allLists.find(l => l.id === listId)
  if (!list) { spendCache.set(key, 0); return 0 }

  const itemsTotal = list.items.reduce((sum, item) =>
    sum + (item.quantity * item.unitPrice), 0)

  const subListsTotal = list.subListIds.reduce((sum, subId) =>
    sum + computeTotalSpent(subId, allLists), 0)

  const result = itemsTotal + subListsTotal
  spendCache.set(key, result)
  return result
}

export function clearSpendCache() {
  spendCache.clear()
}

export function computeOverage(listId, allLists) {
  const list = allLists.find(l => l.id === listId)
  if (!list) return 0
  const totalSpent = computeTotalSpent(listId, allLists)
  return Math.max(0, totalSpent - (list.budgetCeiling || 0))
}

export function computeRemaining(listId, allLists) {
  const list = allLists.find(l => l.id === listId)
  if (!list) return null
  if (list.budgetCeiling == null) return null
  return list.budgetCeiling - computeTotalSpent(listId, allLists)
}

export function getAllDescendantIds(listId, allLists) {
  const list = allLists.find(l => l.id === listId)
  if (!list) return []
  const ids = [...list.subListIds]
  for (const subId of list.subListIds) {
    ids.push(...getAllDescendantIds(subId, allLists))
  }
  return ids
}

export function getDashboardTotals(allLists) {
  const activeLists = allLists.filter(l => !l.isArchived && l.depth === 0)
  let totalBudgeted = 0
  let totalSpent = 0
  for (const list of activeLists) {
    if (list.budgetCeiling != null) totalBudgeted += list.budgetCeiling
    totalSpent += computeTotalSpent(list.id, allLists)
  }
  return { totalBudgeted, totalSpent, activeCount: activeLists.length }
}

export function getEndingSoonCount(allLists) {
  const now = new Date()
  const threeDays = 3 * 24 * 60 * 60 * 1000
  return allLists.filter(l =>
    !l.isArchived &&
    l.period &&
    l.periodStatus === 'active' &&
    new Date(l.period.endDate + 'T23:59:59').getTime() - now.getTime() <= threeDays &&
    new Date(l.period.endDate + 'T23:59:59').getTime() > now.getTime()
  ).length
}

export function getItemCount(listId, allLists) {
  const list = allLists.find(l => l.id === listId)
  if (!list) return 0
  return list.items.filter(i => !i.checked).length
}
