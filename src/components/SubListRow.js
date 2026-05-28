import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import * as Haptics from '../utils/haptics'
import { confirmDestructive } from '../utils/confirm'
import { useTheme } from '../theme/colours'
import { useBudgetState, useBudgetDispatch } from '../context/AppContext'
import { computeTotalSpent, computeOverage } from '../utils/listUtils'
import { formatNaira } from '../utils/money'
import ProgressBar from './ProgressBar'

export default function SubListRow({ subList, parentListId, onPress, onEdit, onDelete, drag }) {
  const theme = useTheme()
  const state = useBudgetState()
  const dispatch = useBudgetDispatch()
  const totalSpent = computeTotalSpent(subList.id, state.lists)
  const overage = computeOverage(subList.id, state.lists)
  const progress = subList.budgetCeiling > 0 ? totalSpent / subList.budgetCeiling : 0
  const isOver = overage > 0
  const accent = subList.colour || theme.accent

  const handleDelete = () => {
    if (!onDelete) return
    confirmDestructive('Delete Sub-list', `Delete "${subList.name}" and all its items?`, 'Delete', () => onDelete(subList.id))
  }

  return (
      <TouchableOpacity
        style={[styles.container, { backgroundColor: accent + '14', borderColor: accent + '40' }]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <View style={styles.main}>
          {drag && (
            <TouchableOpacity onLongPress={drag} delayLongPress={100} style={styles.dragHandle}>
              <Feather name="menu" size={16} color="#C7C7CC" />
            </TouchableOpacity>
          )}

          <View style={styles.content}>
            <View style={styles.nameRow}>
              <Text style={[styles.name, { color: theme.primaryText }]} numberOfLines={1}>
                {subList.name}
              </Text>
              <Text style={[styles.total, { color: theme.primaryText }]}>{formatNaira(totalSpent)}</Text>
              <Feather name="chevron-right" size={16} color={theme.secondaryText} style={{ marginLeft: 4 }} />
            </View>

            <View style={styles.progressRow}>
              <ProgressBar progress={isOver ? 1 : progress} fillColor={accent} height={3} background="rgba(0,0,0,0.06)" />
            </View>

            {isOver && (
              <View style={[styles.overageBadge, { backgroundColor: theme.negative }]}>
                <Text style={[styles.overageText, { color: '#fff' }]}>+{formatNaira(overage)} over</Text>
              </View>
            )}
          </View>

          {onEdit && (
            <TouchableOpacity style={styles.editBtn} onPress={() => onEdit(subList)}>
              <Feather name="more-horizontal" size={18} color={theme.secondaryText} />
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 10, borderWidth: 1, marginHorizontal: 16, marginBottom: 8, padding: 12,
  },
  main: { flexDirection: 'row', alignItems: 'flex-start' },
  dragHandle: { width: 20, height: 44, justifyContent: 'center', alignItems: 'center', marginRight: 4 },
  content: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  name: { fontSize: 15, fontWeight: '500', flex: 1 },
  total: { fontSize: 15, fontWeight: '500', fontVariant: ['tabular-nums'] },
  progressRow: { marginTop: 8, marginBottom: 4 },
  overageBadge: { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, marginTop: 4 },
  overageText: { fontSize: 11, fontWeight: '600' },
  editBtn: { width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginLeft: 4 },
  swipeActions: { flexDirection: 'row', alignItems: 'center', marginLeft: 8 },
  swipeBtn: {
    width: 60, height: '85%', borderRadius: 10,
    justifyContent: 'center', alignItems: 'center', marginLeft: 4,
  },
})
