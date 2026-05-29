import React, { useState, useRef, useEffect } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { useTheme } from '../theme/colours'
import { useBudgetState, useBudgetDispatch } from '../context/AppContext'
import { isFeatureEnabled } from '../utils/featureUtils'
import { validatePriceInput, displayPrice, formatNaira } from '../utils/money'

export default function ItemRow({ item, listId, onEdit, onDelete }) {
  const theme = useTheme()
  const state = useBudgetState()
  const dispatch = useBudgetDispatch()
  const list = state.lists.find(l => l.id === listId)
  if (!list) return null

  const globalDefaults = state.settings.globalDefaults
  const showQuantity = isFeatureEnabled('quantityField', list, globalDefaults)

  const colour = list.colour || theme.accent
  const [nameVal, setNameVal] = useState(item.name || '')
  const [priceVal, setPriceVal] = useState(displayPrice(item.unitPrice))
  const [qtyVal, setQtyVal] = useState(String(item.quantity || 1))
  const nameRef = useRef(null)
  const priceRef = useRef(null)
  const qtyRef = useRef(null)

  useEffect(() => {
    if (!nameRef.current?.isFocused()) setNameVal(item.name || '')
    if (!priceRef.current?.isFocused()) setPriceVal(displayPrice(item.unitPrice))
    if (!qtyRef.current?.isFocused()) setQtyVal(String(item.quantity || 1))
  }, [item.name, item.unitPrice, item.quantity, item.id])

  const lineTotal = item.quantity * item.unitPrice
  const showLineTotal = showQuantity && item.quantity > 1

  const commitName = () => {
    const trimmed = nameVal.trim()
    if (trimmed) {
      const cap = trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
      if (cap !== item.name) {
        dispatch({ type: 'UPDATE_ITEM', payload: { listId, item: { id: item.id, name: cap } } })
      }
      setNameVal(cap)
    } else {
      setNameVal(item.name || '')
    }
  }

  const commitPrice = () => {
    const trimmed = priceVal.trim().replace(/[^0-9.]/g, '')
    if (trimmed) {
      const np = Math.round(parseFloat(trimmed) * 100) || 0
      if (np !== item.unitPrice) {
        dispatch({ type: 'UPDATE_ITEM', payload: { listId, item: { id: item.id, unitPrice: np } } })
      }
      setPriceVal(displayPrice(np))
    } else {
      setPriceVal(displayPrice(item.unitPrice))
    }
  }

  const commitQty = () => {
    const trimmed = qtyVal.trim()
    const n = parseInt(trimmed, 10)
    if (!isNaN(n) && n >= 1 && n <= 999 && n !== item.quantity) {
      dispatch({ type: 'UPDATE_ITEM', payload: { listId, item: { id: item.id, quantity: n } } })
      setQtyVal(String(n))
    } else {
      setQtyVal(String(item.quantity || 1))
    }
  }

  const handleQtyChange = (t) => {
    setQtyVal(t.replace(/[^0-9]/g, ''))
  }

  const toggle = () => {
    dispatch({ type: 'TOGGLE_ITEM', payload: { listId, itemId: item.id } })
  }

  return (
    <View style={[styles.tile, { backgroundColor: theme.rowBackground, borderColor: theme.separator }, item.checked && styles.checkedTile]}>
        <View style={styles.main}>

          <TouchableOpacity onPress={toggle} style={styles.checkboxArea} accessibilityLabel={item.checked ? `Uncheck ${item.name}` : `Check ${item.name}`} accessibilityRole="checkbox" accessibilityState={{ checked: item.checked }}>
            <View style={[styles.checkbox, item.checked ? { backgroundColor: colour, borderColor: colour } : { borderColor: colour }]}>
              {item.checked && <Feather name="check" size={14} color="#fff" />}
            </View>
          </TouchableOpacity>

          <TextInput
            ref={nameRef}
            style={[styles.nameInput, { color: item.checked ? theme.checkedText : theme.primaryText }, item.checked && styles.checkedName]}
            value={nameVal}
            onChangeText={setNameVal}
            onBlur={commitName}
            onSubmitEditing={commitName}
            placeholder="Item name"
            placeholderTextColor={theme.placeholderText}
            editable={!item.checked}
            returnKeyType="next"
            maxLength={100}
          />

          {showQuantity && (
            <>
              <TextInput
                ref={qtyRef}
                style={[styles.qtyInput, { color: item.checked ? theme.checkedText : theme.primaryText }]}
                value={qtyVal}
                onChangeText={handleQtyChange}
                onBlur={commitQty}
                onSubmitEditing={commitQty}
                keyboardType="number-pad"
                editable={!item.checked}
                selectTextOnFocus
                maxLength={3}
              />
              <Text style={[styles.separator, { color: theme.placeholderText }]}>{'\u00D7'}</Text>
            </>
          )}

          <TextInput
            ref={priceRef}
            style={[styles.priceInput, { color: item.checked ? theme.checkedText : theme.primaryText }]}
            value={priceVal}
            onChangeText={t => setPriceVal(validatePriceInput(t))}
            onBlur={commitPrice}
            onSubmitEditing={commitPrice}
            placeholder={'\u2014'}
            placeholderTextColor={theme.placeholderText}
            editable={!item.checked}
            keyboardType="decimal-pad"
            returnKeyType="done"
          />

          {showLineTotal && (
            <>
              <Text style={[styles.separator, { color: theme.placeholderText }]}>={' '}</Text>
              <Text style={[styles.lineTotal, { color: item.checked ? theme.checkedText : theme.secondaryText }]}>
                {formatNaira(lineTotal)}
              </Text>
            </>
          )}

          {!item.checked && onEdit && (
            <TouchableOpacity style={styles.editBtn} onPress={() => onEdit(item)} accessibilityLabel={`Edit ${item.name}`} accessibilityRole="button">
              <Feather name="more-horizontal" size={18} color={theme.secondaryText} />
            </TouchableOpacity>
          )}
        </View>
      </View>
  )
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginHorizontal: 16,
    marginBottom: 8,
  },
  checkedTile: {},
  main: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxArea: { padding: 4 },
  checkbox: {
    width: 24, height: 24, borderRadius: 12, borderWidth: 1.5,
    justifyContent: 'center', alignItems: 'center',
  },
  nameInput: {
    flex: 1, fontSize: 15, fontWeight: '500',
    paddingVertical: 8, paddingHorizontal: 8, minWidth: 40,
  },
  checkedName: { textDecorationLine: 'line-through' },
  qtyInput: {
    width: 36, fontSize: 15, textAlign: 'center',
    paddingVertical: 8, fontVariant: ['tabular-nums'],
  },
  separator: { fontSize: 13, marginHorizontal: 2 },
  priceInput: { fontSize: 15, textAlign: 'right', paddingVertical: 8, width: 72, fontVariant: ['tabular-nums'] },
  lineTotal: { fontSize: 15, width: 76, textAlign: 'right', fontVariant: ['tabular-nums'] },
  editBtn: { width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginLeft: 4 },
})
