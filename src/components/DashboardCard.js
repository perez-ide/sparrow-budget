import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { useTheme } from '../theme/colours'
import { useBudgetState } from '../context/AppContext'
import { getDashboardTotals, getEndingSoonCount, getItemCount } from '../utils/listUtils'
import { formatNaira } from '../utils/money'
import ProgressBar from './ProgressBar'

export default function DashboardCard() {
  const theme = useTheme()
  const state = useBudgetState()
  const { totalBudgeted, totalSpent, activeCount } = getDashboardTotals(state.lists)
  const endingSoon = getEndingSoonCount(state.lists)
  const progress = totalBudgeted > 0 ? totalSpent / totalBudgeted : 0
  const isOverspent = totalSpent > totalBudgeted && totalBudgeted > 0

  const totalItems = state.lists
    .filter(l => !l.isArchived && l.depth === 0)
    .reduce((s, l) => s + getItemCount(l.id, state.lists), 0)

  return (
    <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.separator }]}>
      <View style={styles.topRow}>
        <View style={styles.statCol}>
          <Text style={[styles.label, { color: theme.secondaryText }]}>TOTAL BUDGETED</Text>
          <Text style={[styles.value, { color: theme.primaryText }]}>
            {formatNaira(totalBudgeted)}
          </Text>
        </View>
        <View style={[styles.statCol, styles.rightCol]}>
          <Text style={[styles.label, { color: theme.secondaryText }]}>TOTAL ALLOCATED</Text>
          <Text style={[styles.value, { color: isOverspent ? theme.negative : theme.primaryText }]}>
            {formatNaira(totalSpent)}
          </Text>
        </View>
      </View>

      <View style={styles.progressRow}>
        <ProgressBar
          progress={isOverspent ? 1 : progress}
          fillColor={isOverspent ? theme.negative : theme.accent}
          height={6}
          background="rgba(0,0,0,0.06)"
        />
      </View>

      <View style={styles.bottomRow}>
        <Text style={[styles.meta, { color: theme.cardSubText }]}>
          {activeCount} active
          {endingSoon > 0 ? (
            <Text style={{ color: theme.negative }}>{' \u00B7 '}{endingSoon} ending soon</Text>
          ) : null}
          {' \u00B7 '}{totalItems} remaining
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 16,
    borderWidth: 0.5,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statCol: {
    flex: 1,
  },
  rightCol: {
    alignItems: 'flex-end',
  },
  label: {
    fontSize: 7,
    fontWeight: '400',
    letterSpacing: 0.08,
    marginBottom: 4,
  },
  value: {
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
  progressRow: {
    marginBottom: 8,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  meta: {
    fontSize: 8,
  },
})
