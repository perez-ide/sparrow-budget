export function getMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1)
  const startOffset = (firstDay.getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const grid = []
  let dayCounter = 1 - startOffset
  for (let row = 0; row < 6; row++) {
    const week = []
    for (let col = 0; col < 7; col++) {
      if (dayCounter < 1 || dayCounter > daysInMonth) {
        week.push(null)
      } else {
        week.push(new Date(year, month, dayCounter))
      }
      dayCounter++
    }
    grid.push(week)
  }
  return grid
}

export function computeNextPeriod(period) {
  if (!period) return null
  const start = new Date(period.endDate)
  start.setDate(start.getDate() + 1)

  switch (period.type) {
    case 'weekly': {
      const end = new Date(start)
      end.setDate(end.getDate() + 6)
      return { ...period, startDate: toDateString(start), endDate: toDateString(end) }
    }
    case 'fortnightly': {
      const end = new Date(start)
      end.setDate(end.getDate() + 13)
      return { ...period, startDate: toDateString(start), endDate: toDateString(end) }
    }
    case 'monthly': {
      const nextMonth = new Date(start.getFullYear(), start.getMonth() + 1, 1)
      const lastDay = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0)
      return { ...period, startDate: toDateString(nextMonth), endDate: toDateString(lastDay) }
    }
    case 'custom':
      return null
    default:
      return null
  }
}

export function toDateString(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatDateRange(period) {
  if (!period) return ''
  const start = new Date(period.startDate + 'T00:00:00')
  const end = new Date(period.endDate + 'T00:00:00')
  const startStr = `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]}`
  const endStr = `${end.getDate()} ${MONTHS_SHORT[end.getMonth()]}`
  if (start.getMonth() !== end.getMonth()) {
    return `${startStr} \u2013 ${endStr}`
  }
  return `${start.getDate()}\u2013${end.getDate()} ${MONTHS_SHORT[end.getMonth()]}`
}

export function getDaysRemaining(period, periodStatus) {
  if (!period || periodStatus === 'archived') return null
  const end = new Date(period.endDate + 'T23:59:59')
  const now = new Date()
  const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  if (diff < 0) {
    if (periodStatus === 'ended_kept_open') return `Ended ${Math.abs(diff)} days ago`
    return null
  }
  if (diff === 0) return 'Ends today'
  if (diff === 1) return '1 day left'
  return `${diff} days left`
}

const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

const MONTHS_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December']

export function formatMonthHeader(year, month) {
  return `${MONTHS_FULL[month]} ${year}`
}

export function getDaySpendData(date, allLists) {
  const dateStr = toDateString(date)
  const entries = []
  for (const list of allLists) {
    if (list.isArchived || list.depth > 0) continue
    const itemsOnDate = list.items.filter(i => {
      if (!i.checked) return false
      const created = i.createdAt ? new Date(i.createdAt) : null
      if (!created) return false
      return toDateString(created) === dateStr
    })
    if (itemsOnDate.length > 0) {
      entries.push({
        listId: list.id,
        colour: list.colour,
        total: itemsOnDate.reduce((s, i) => s + i.quantity * i.unitPrice, 0),
      })
    }
  }
  return entries
}

export function getListsForMonth(year, month, allLists) {
  const monthStart = new Date(year, month, 1)
  const monthEnd = new Date(year, month + 1, 0)
  return allLists.filter(l => {
    if (l.isArchived || !l.period) return false
    const listStart = new Date(l.period.startDate + 'T00:00:00')
    const listEnd = new Date(l.period.endDate + 'T00:00:00')
    return listStart <= monthEnd && listEnd >= monthStart
  })
}
