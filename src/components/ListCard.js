import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { useTheme } from '../theme/colours'
import { useBudgetState } from '../context/AppContext'
import { computeTotalSpent, computeRemaining, getItemCount } from '../utils/listUtils'
import { formatNaira } from '../utils/money'
import { formatDateRange, getDaysRemaining } from '../utils/calendarUtils'
import ProgressBar from './ProgressBar'

export default function ListCard({ list, onPress, onLongPress }) {
  const theme = useTheme()
  const state = useBudgetState()
  const totalSpent = computeTotalSpent(list.id, state.lists)
  const remaining = computeRemaining(list.id, state.lists)
  const progress = list.budgetCeiling > 0 ? totalSpent / list.budgetCeiling : 0
  const isOverspent = totalSpent > (list.budgetCeiling || 0)
  const previewItems = list.items.filter(i => !i.checked).slice(0, 3).map(i => i.name)

  const dateRange = list.period ? formatDateRange(list.period) : null
  const daysLeft = list.period ? getDaysRemaining(list.period, list.periodStatus) : null
  const isEnded = list.periodStatus === 'ended_kept_open'

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.separator }]}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={300}
      activeOpacity={0.7}
      accessibilityLabel={`${list.name}, ${formatNaira(totalSpent)} of ${list.budgetCeiling ? formatNaira(list.budgetCeiling) : 'no budget'}`}
      accessibilityRole="button"
    >
      {isEnded && (
        <View style={styles.endedBadge}>
          <Text style={styles.endedText}>ENDED</Text>
        </View>
      )}

      <View style={styles.topRow}>
        <Text style={[styles.name, { color: theme.primaryText }]} numberOfLines={1}>
          {list.name}
        </Text>
        <TouchableOpacity onPress={onLongPress} style={styles.menuBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityLabel={`Options for ${list.name}`} accessibilityRole="button">
          <Feather name="more-horizontal" size={18} color={theme.cardSubText} />
        </TouchableOpacity>
        <View style={[styles.dot, { backgroundColor: list.colour }]} />
      </View>

      <View style={styles.progressRow}>
        <ProgressBar progress={isOverspent ? 1 : progress} fillColor={list.colour} height={6} background="rgba(0,0,0,0.06)" />
      </View>

      <View style={styles.metaRow}>
        <Text style={[styles.metaText, { color: theme.cardSubText }]}>
          {formatNaira(totalSpent)} of {list.budgetCeiling ? formatNaira(list.budgetCeiling) : '\u2014'}
        </Text>
        <Text style={[styles.metaText, { color: isOverspent ? theme.negative : theme.cardSubText }]}>
          {remaining != null ? (remaining >= 0 ? formatNaira(remaining) : '-' + formatNaira(Math.abs(remaining))) : ''} left
        </Text>
      </View>

      {dateRange && (
        <Text style={[styles.dateRange, { color: theme.cardSubText }]}>
          {dateRange}{daysLeft ? ' \u00B7 ' + daysLeft : ''}
        </Text>
      )}

      {previewItems.length > 0 && (
        <Text style={[styles.preview, { color: theme.cardSubText }]} numberOfLines={1}>
          {previewItems.join(', ')}
        </Text>
      )}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 12,
    borderWidth: 0.5,
    position: 'relative',
  },
  endedBadge: {
    position: 'absolute', top: 12, right: 12,
    backgroundColor: '#636366', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  endedText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  name: { fontSize: 17, fontWeight: '500', flex: 1, marginRight: 8 },
  menuBtn: { width: 28, height: 28, borderRadius: 6, justifyContent: 'center', alignItems: 'center', marginRight: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  progressRow: { marginBottom: 8 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  metaText: { fontSize: 12 },
  dateRange: { fontSize: 12, marginBottom: 2 },
  preview: { fontSize: 12, marginTop: 2 },
})
