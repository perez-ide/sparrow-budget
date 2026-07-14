import React, { useState, useRef } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../theme/colours'
import { useBudgetState, useBudgetDispatch } from '../context/AppContext'
import { computeTotalSpent, computeRemaining, computeOverage } from '../utils/listUtils'
import { formatNaira, validatePriceInput } from '../utils/money'

export default function FooterBar({ listId, accent }) {
  const theme = useTheme()
  const state = useBudgetState()
  const dispatch = useBudgetDispatch()
  const insets = useSafeAreaInsets()
  const [editing, setEditing] = useState(false)
  const [editVal, setEditVal] = useState('')
  const inputRef = useRef(null)

  const list = state.lists.find(l => l.id === listId)
  if (!list) return null

  const totalSpent = computeTotalSpent(listId, state.lists)
  const remaining = computeRemaining(listId, state.lists)
  const overageCount = list.subListIds.filter(sid => computeOverage(sid, state.lists) > 0).length

  const rc = remaining === null ? 'neutral' : remaining >= 0 ? 'positive' : 'negative'
  const colour = accent || theme.accent

  const startEdit = () => {
    setEditVal(list.budgetCeiling != null ? (list.budgetCeiling / 100).toFixed(2) : '')
    setEditing(true)
    setTimeout(() => inputRef.current?.focus(), 100)
  }

  const saveBudget = () => {
    const trimmed = editVal.trim()
    if (trimmed) {
      const n = parseFloat(trimmed) || 0
      dispatch({
        type: 'SET_LIST_BUDGET',
        payload: { id: listId, budgetCeiling: Math.round(n * 100) },
      })
    } else {
      dispatch({
        type: 'SET_LIST_BUDGET',
        payload: { id: listId, budgetCeiling: null },
      })
    }
    setEditing(false)
  }

  return (
    <View
      style={[
        styles.footer,
        {
          backgroundColor: theme.rowBackground,
          borderTopColor: theme.separator,
          paddingBottom: Math.max(insets.bottom, 24),
        },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.col}>
          <Text style={[styles.label, { color: theme.secondaryText }]}>BUDGET</Text>
          {editing ? (
            <TextInput
              ref={inputRef}
              style={[styles.budgetEdit, { borderBottomColor: colour, color: theme.primaryText }]}
              value={editVal}
              onChangeText={t => setEditVal(validatePriceInput(t))}
              onBlur={saveBudget}
              onSubmitEditing={saveBudget}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={theme.placeholderText}
              returnKeyType="done"
              accessibilityLabel="Budget ceiling"
              accessibilityRole="none"
            />
          ) : (
            <TouchableOpacity onPress={startEdit} accessibilityLabel="Edit budget ceiling" accessibilityRole="button">
              <Text style={[styles.value, { color: theme.primaryText }]}>
                {list.budgetCeiling != null ? formatNaira(list.budgetCeiling) : '\u2014'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={[styles.col, styles.rightCol]}>
          <Text style={[styles.label, { color: theme.secondaryText }]}>REMAINING</Text>
          <Text style={[styles.value, { color: remainingColor(rc, theme) }]}>
            {remaining === null
              ? '\u2014'
              : (remaining >= 0 ? '' : '\u2212') + formatNaira(Math.abs(remaining))}
          </Text>
        </View>
      </View>

      {overageCount > 0 && (
        <Text style={[styles.overageNotice, { color: theme.negative }]}>
          {overageCount} sub-list{overageCount > 1 ? 's' : ''} over budget
        </Text>
      )}
    </View>
  )
}

function remainingColor(rc, theme) {
  if (rc === 'positive') return theme.positive
  if (rc === 'negative') return theme.negative
  return theme.primaryText
}

const styles = StyleSheet.create({
  footer: {
    borderTopWidth: 0.5,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  col: {
    flexDirection: 'column',
  },
  rightCol: {
    alignItems: 'flex-end',
  },
  label: {
    fontSize: 8,
    fontWeight: '500',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  value: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  budgetEdit: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    borderBottomWidth: 1.5,
    paddingVertical: 0,
    minWidth: 80,
  },
  overageNotice: {
    fontSize: 8,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 4,
  },
})
