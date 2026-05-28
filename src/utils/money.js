export const toKobo = (nairaString) => Math.round(parseFloat(nairaString) * 100)

export const toNaira = (kobo) => kobo / 100

export const formatNaira = (kobo) => {
  return '\u20A6' + (kobo / 100).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export const formatNairaShort = (kobo) => {
  const naira = kobo / 100
  if (naira >= 1000000) return '\u20A6' + (naira / 1000000).toFixed(1) + 'M'
  if (naira >= 1000) return '\u20A6' + (naira / 1000).toFixed(1) + 'K'
  return formatNaira(kobo)
}

export const validatePriceInput = (v) => {
  let c = v.replace(/[^0-9.]/g, '')
  const p = c.split('.')
  if (p.length > 2) c = p[0] + '.' + p.slice(1).join('')
  if (p.length === 2 && p[1].length > 2) c = p[0] + '.' + p[1].slice(0, 2)
  return c
}

export const displayPrice = (cents) => {
  if (!cents || cents <= 0) return ''
  return (cents / 100).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}
