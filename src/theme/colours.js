export const ACCENTS = [
  '#3B6AE8', '#1DB8A0', '#6B5EF8', '#34C759',
  '#E8573B', '#8EA833', '#D4537E', '#F5A623',
  '#1A3A6B', '#C9A227', '#5F6B7A', '#C0392B',
]

export const DEFAULT_COLOUR = '#3B6AE8'

export const darkTheme = {
  accent: '#5B8AFF',
  accentDeep: '#1A1750',
  accentViolet: '#7B6EFF',
  incomeGreen: '#25D186',
  expenseRed: '#FF5555',
  primaryText: '#F0F0F0',
  secondaryText: '#9090A0',
  tertiaryText: '#666680',
  cardTitleText: '#FFFFFF',
  cardSubText: '#9090A0',
  positive: '#25D186',
  negative: '#FF5555',
  destructive: '#FF5555',
  separator: 'rgba(255,255,255,0.10)',
  rowBackground: '#1C1C1E',
  sectionBackground: '#111111',
  cardBackground: '#1C1C1E',
  incomeChipBg: 'rgba(37,209,134,0.12)',
  expenseChipBg: 'rgba(255,85,85,0.12)',
  iconChipBg: '#2C2C2E',
  placeholderText: '#55556A',
  checkedText: '#636366',
  alertStrip: 'rgba(255,85,85,0.10)',
  overlay: 'rgba(0,0,0,0.60)',
}

export function useTheme() {
  return darkTheme
}
