import { toKobo, toNaira, formatNaira, formatNairaShort, validatePriceInput, displayPrice } from '../money'

describe('money utils', () => {
  describe('toKobo', () => {
    it('converts naira string to kobo', () => {
      expect(toKobo('100')).toBe(10000)
      expect(toKobo('100.50')).toBe(10050)
      expect(toKobo('0')).toBe(0)
    })
  })

  describe('toNaira', () => {
    it('converts kobo to naira', () => {
      expect(toNaira(10000)).toBe(100)
      expect(toNaira(10050)).toBe(100.5)
      expect(toNaira(0)).toBe(0)
    })
  })

  describe('formatNaira', () => {
    it('formats kobo as naira string', () => {
      expect(formatNaira(10000)).toBe('\u20A6100.00')
      expect(formatNaira(10050)).toBe('\u20A6100.50')
      expect(formatNaira(0)).toBe('\u20A60.00')
    })
  })

  describe('formatNairaShort', () => {
    it('formats large amounts with M/K suffix', () => {
      expect(formatNairaShort(100000000)).toBe('\u20A61.0M')
      expect(formatNairaShort(100000)).toBe('\u20A61.0K')
      expect(formatNairaShort(10000)).toBe('\u20A6100.00')
    })
  })

  describe('validatePriceInput', () => {
    it('strips non-numeric characters', () => {
      expect(validatePriceInput('abc100')).toBe('100')
      expect(validatePriceInput('10.0')).toBe('10.0')
    })

    it('allows only one decimal point (joins extra parts)', () => {
      expect(validatePriceInput('10.20.30')).toBe('10.2030')
    })

    it('limits to 2 decimal places', () => {
      expect(validatePriceInput('10.123')).toBe('10.12')
    })
  })

  describe('displayPrice', () => {
    it('returns empty string for falsy or zero values', () => {
      expect(displayPrice(0)).toBe('')
      expect(displayPrice(null)).toBe('')
      expect(displayPrice(undefined)).toBe('')
    })

    it('formats positive amounts', () => {
      expect(displayPrice(10000)).toBe('100.00')
    })
  })
})
