import { computeTotalSpent, computeOverage, computeRemaining, getDashboardTotals, getEndingSoonCount, getItemCount, clearSpendCache } from '../listUtils'

const mockLists = [
  {
    id: 'list1',
    name: 'Groceries',
    budgetCeiling: 50000,
    isArchived: false,
    depth: 0,
    parentId: null,
    period: null,
    periodStatus: 'active',
    items: [
      { id: 'i1', name: 'Rice', quantity: 2, unitPrice: 4500, checked: false },
      { id: 'i2', name: 'Beans', quantity: 1, unitPrice: 3000, checked: true },
    ],
    subListIds: ['sub1'],
  },
  {
    id: 'sub1',
    name: 'Fruits',
    budgetCeiling: 10000,
    isArchived: false,
    depth: 1,
    parentId: 'list1',
    period: null,
    periodStatus: 'active',
    items: [
      { id: 'i3', name: 'Apple', quantity: 3, unitPrice: 500, checked: false },
    ],
    subListIds: [],
  },
  {
    id: 'list2',
    name: 'Utilities',
    budgetCeiling: null,
    isArchived: false,
    depth: 0,
    parentId: null,
    period: null,
    periodStatus: 'active',
    items: [],
    subListIds: [],
  },
]

beforeEach(() => {
  clearSpendCache()
})

describe('listUtils', () => {
  describe('computeTotalSpent', () => {
    it('computes total for list with items and sub-lists', () => {
      expect(computeTotalSpent('list1', mockLists)).toBe(13500)
    })

    it('returns 0 for non-existent list', () => {
      expect(computeTotalSpent('nonexistent', mockLists)).toBe(0)
    })

    it('computes sub-list total independently', () => {
      expect(computeTotalSpent('sub1', mockLists)).toBe(1500)
    })

    it('returns 0 for list with no items', () => {
      expect(computeTotalSpent('list2', mockLists)).toBe(0)
    })
  })

  describe('computeOverage', () => {
    it('returns 0 when under budget', () => {
      expect(computeOverage('sub1', mockLists)).toBe(0)
    })

    it('computes overage when over budget', () => {
      const lists = [{ ...mockLists[0], budgetCeiling: 5000, items: [{ id: 'i1', name: 'X', quantity: 1, unitPrice: 8000, checked: false }] }]
      expect(computeOverage('list1', lists)).toBe(3000)
    })

    it('returns 0 for list with no budget', () => {
      expect(computeOverage('list2', mockLists)).toBe(0)
    })
  })

  describe('computeRemaining', () => {
    it('computes remaining budget', () => {
      expect(computeRemaining('list1', mockLists)).toBe(36500)
    })

    it('returns null when no budget set', () => {
      expect(computeRemaining('list2', mockLists)).toBeNull()
    })

    it('returns null for non-existent list', () => {
      expect(computeRemaining('nonexistent', mockLists)).toBeNull()
    })
  })

  describe('getDashboardTotals', () => {
    it('computes totals across active lists', () => {
      const result = getDashboardTotals(mockLists)
      expect(result.totalBudgeted).toBe(50000)
      expect(result.totalSpent).toBe(13500)
      expect(result.activeCount).toBe(2)
    })
  })

  describe('getEndingSoonCount', () => {
    it('counts lists ending within 3 days', () => {
      const soon = new Date()
      soon.setDate(soon.getDate() + 2)
      const endDate = soon.toISOString().split('T')[0]
      const lists = [{
        ...mockLists[0],
        period: { type: 'weekly', startDate: '2026-01-01', endDate },
        periodStatus: 'active',
      }]
      expect(getEndingSoonCount(lists)).toBe(1)
    })

    it('does not count ended lists', () => {
      const lists = [{
        ...mockLists[0],
        period: { type: 'weekly', startDate: '2026-01-01', endDate: '2026-01-07' },
        periodStatus: 'ended_kept_open',
      }]
      expect(getEndingSoonCount(lists)).toBe(0)
    })
  })

  describe('getItemCount', () => {
    it('counts unchecked items', () => {
      expect(getItemCount('list1', mockLists)).toBe(1)
    })

    it('returns 0 for non-existent list', () => {
      expect(getItemCount('nonexistent', mockLists)).toBe(0)
    })
  })
})
