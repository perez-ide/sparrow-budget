import * as FileSystem from 'expo-file-system'
import * as Sharing from 'expo-sharing'

function formatKobo(kobo) {
  return (kobo / 100).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function escapeCsv(val) {
  const str = String(val ?? '')
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return '"' + str.replace(/"/g, '""') + '"'
  }
  return str
}

export function generateCsv(list, allLists) {
  const rows = [['Name', 'Quantity', 'Unit Price (N)', 'Total (N)', 'Checked']]

  const unchecked = list.items.filter(i => !i.checked).sort((a, b) => a.order - b.order)
  const checked = list.items.filter(i => i.checked).sort((a, b) => a.order - b.order)

  for (const item of [...unchecked, ...checked]) {
    const total = (item.quantity || 1) * (item.unitPrice || 0)
    rows.push([
      escapeCsv(item.name || 'Untitled'),
      String(item.quantity || 1),
      formatKobo(item.unitPrice || 0),
      formatKobo(total),
      item.checked ? 'Yes' : 'No',
    ])
  }

  if (list.subListIds?.length) {
    for (const subId of list.subListIds) {
      const sub = allLists.find(l => l.id === subId)
      if (!sub || !sub.items?.length) continue
      rows.push([])
      rows.push([`--- Sub-list: ${sub.name} ---`])
      const subUnchecked = sub.items.filter(i => !i.checked).sort((a, b) => a.order - b.order)
      const subChecked = sub.items.filter(i => i.checked).sort((a, b) => a.order - b.order)
      for (const item of [...subUnchecked, ...subChecked]) {
        const total = (item.quantity || 1) * (item.unitPrice || 0)
        rows.push([
          escapeCsv(item.name || 'Untitled'),
          String(item.quantity || 1),
          formatKobo(item.unitPrice || 0),
          formatKobo(total),
          item.checked ? 'Yes' : 'No',
        ])
      }
    }
  }

  rows.push([])
  const grandTotal = list.items.reduce((s, i) => s + ((i.quantity || 1) * (i.unitPrice || 0)), 0)
  rows.push(['Grand Total', '', '', formatKobo(grandTotal), ''])

  return rows.map(r => r.join(',')).join('\n')
}

export async function shareCsv(list, allLists) {
  const csv = generateCsv(list, allLists)
  const filename = `${list.name.replace(/[^a-zA-Z0-9]/g, '_')}.csv`
  const path = `${FileSystem.cacheDirectory}${filename}`

  await FileSystem.writeAsStringAsync(path, csv, {
    encoding: FileSystem.EncodingType.UTF8,
  })

  await Sharing.shareAsync(path, {
    mimeType: 'text/csv',
    dialogTitle: `Export ${list.name}`,
  })
}
