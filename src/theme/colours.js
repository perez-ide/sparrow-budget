import { Platform, useColorScheme } from 'react-native'

export const ACCENTS = [
  '#3B6AE8', '#1DB8A0', '#6B5EF8', '#34C759',
  '#E8573B', '#8EA833', '#D4537E', '#F5A623',
  '#1A3A6B', '#C9A227', '#5F6B7A', '#C0392B',
]

export const DEFAULT_COLOUR = '#3B6AE8'

export const lightTheme = {
  accent: '#3B6AE8',
  accentDeep: '#231F6B',
  accentViolet: '#6B5EF8',
  incomeGreen: '#1EAF6E',
  expenseRed: '#E83B3B',
  primaryText: '#111111',
  secondaryText: '#8A8A9A',
  tertiaryText: '#AAAABC',
  cardTitleText: '#FFFFFF',
  cardSubText: '#8A8A9A',
  positive: '#1EAF6E',
  negative: '#E83B3B',
  destructive: '#E83B3B',
  separator: 'rgba(0,0,0,0.10)',
  rowBackground: '#FFFFFF',
  sectionBackground: '#F5F5F7',
  cardBackground: '#FFFFFF',
  incomeChipBg: 'rgba(30,175,110,0.10)',
  expenseChipBg: 'rgba(232,59,59,0.10)',
  iconChipBg: '#F5F5F7',
  placeholderText: '#AAAABC',
  checkedText: '#8E8E93',
  alertStrip: 'rgba(232,59,59,0.08)',
  overlay: 'rgba(0,0,0,0.40)',
}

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
  const scheme = useColorScheme()
  if (Platform.OS === 'web') return darkTheme
  return scheme === 'dark' ? darkTheme : lightTheme
}
