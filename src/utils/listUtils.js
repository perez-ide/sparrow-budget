export function computeTotalSpent(listId, allLists) {
  const list = allLists.find(l => l.id === listId)
  if (!list) return 0

  const itemsTotal = list.items.reduce((sum, item) =>
    sum + (item.quantity * item.unitPrice), 0)

  const subListsTotal = list.subListIds.reduce((sum, subId) =>
    sum + computeTotalSpent(subId, allLists), 0)

  return itemsTotal + subListsTotal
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

export function getSubListOverageBadge(subListId, allLists) {
  const overage = computeOverage(subListId, allLists)
  if (overage <= 0) return null
  return overage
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

export function findListContainingItem(itemId, allLists) {
  for (const list of allLists) {
    if (list.items.some(i => i.id === itemId)) return list
  }
  return null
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
