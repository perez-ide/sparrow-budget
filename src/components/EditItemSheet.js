import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, Modal, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Animated, PanResponder,
} from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { useTheme } from '../theme/colours'
import { useBudgetState, useBudgetDispatch } from '../context/AppContext'
import { isFeatureEnabled } from '../utils/featureUtils'
import { validatePriceInput } from '../utils/money'

export default function EditItemSheet({ visible, onClose, listId, item }) {
  const theme = useTheme()
  const state = useBudgetState()
  const dispatch = useBudgetDispatch()
  const list = state.lists.find(l => l.id === listId)
  const globalDefaults = state.settings.globalDefaults
  const showQuantity = isFeatureEnabled('quantityField', list, globalDefaults)
  const showSubLists = isFeatureEnabled('subLists', list, globalDefaults)
  const canConvert = list && list.depth < 2 && showSubLists

  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (visible && item) {
      setName(item.name || '')
      setPrice(item.unitPrice ? (item.unitPrice / 100).toFixed(2) : '')
      setQuantity(String(item.quantity || 1))
      setNotes(item.notes || '')
    }
  }, [visible, item])

  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const translateY = useRef(new Animated.Value(0)).current
  const panResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 5,
    onPanResponderMove: (_, g) => { if (g.dy > 0) translateY.setValue(g.dy) },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 60) { onCloseRef.current() }
      else { Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start() }
    },
  })).current

  useEffect(() => { if (visible) translateY.setValue(0) }, [visible])

  if (!item || !list) return null

  const handleSave = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    const updates = {
      id: item.id,
      name: trimmed.charAt(0).toUpperCase() + trimmed.slice(1),
      unitPrice: Math.round((parseFloat(price) || 0) * 100),
      quantity: Math.max(1, parseInt(quantity, 10) || 1),
      notes: notes.trim(),
    }
    dispatch({ type: 'UPDATE_ITEM', payload: { listId, item: updates } })
    onClose()
  }

  const handleDelete = () => {
    if (listId && item.id) {
      dispatch({ type: 'DELETE_ITEM', payload: { listId, itemId: item.id } })
      onClose()
    }
  }

  const handleConvertToSubList = () => {
    dispatch({ type: 'CONVERT_ITEM_TO_SUBLIST', payload: { listId, itemId: item.id } })
    onClose()
  }

  const handleMoveUp = () => {
    const unchecked = list.items.filter(i => !i.checked).sort((a, b) => a.order - b.order)
    const idx = unchecked.findIndex(i => i.id === item.id)
    if (idx <= 0) return
    const items = list.items.map(i => {
      if (i.id === unchecked[idx].id) return { ...i, order: unchecked[idx - 1].order }
      if (i.id === unchecked[idx - 1].id) return { ...i, order: unchecked[idx].order }
      return i
    })
    dispatch({ type: 'REORDER_ITEMS', payload: { listId, items } })
    onClose()
  }

  const handleMoveDown = () => {
    const unchecked = list.items.filter(i => !i.checked).sort((a, b) => a.order - b.order)
    const idx = unchecked.findIndex(i => i.id === item.id)
    if (idx < 0 || idx >= unchecked.length - 1) return
    const items = list.items.map(i => {
      if (i.id === unchecked[idx].id) return { ...i, order: unchecked[idx + 1].order }
      if (i.id === unchecked[idx + 1].id) return { ...i, order: unchecked[idx].order }
      return i
    })
    dispatch({ type: 'REORDER_ITEMS', payload: { listId, items } })
    onClose()
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose}>
          <View />
        </TouchableOpacity>
        <View style={[styles.sheet, { backgroundColor: theme.rowBackground }]}>
          <Animated.View style={{ transform: [{ translateY }] }}>
            <View {...panResponder.panHandlers} style={styles.dragArea}>
              <View style={[styles.handle, { backgroundColor: theme.secondaryText }]} />
            </View>
            <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
            <Text style={[styles.title, { color: theme.primaryText }]}>Edit Item</Text>

            <TextInput
              style={[styles.input, { color: theme.primaryText, borderColor: theme.separator }]}
              value={name}
              onChangeText={setName}
              placeholder="Item name"
              placeholderTextColor={theme.placeholderText}
              maxLength={100}
              returnKeyType="next"
            />

            <TextInput
              style={[styles.input, { color: theme.primaryText, borderColor: theme.separator }]}
              value={price}
              onChangeText={t => setPrice(validatePriceInput(t))}
              placeholder="Price"
              placeholderTextColor={theme.placeholderText}
              keyboardType="decimal-pad"
              returnKeyType="next"
            />

            {showQuantity && (
              <TextInput
                style={[styles.input, { color: theme.primaryText, borderColor: theme.separator }]}
                value={quantity}
                onChangeText={t => setQuantity(t.replace(/[^0-9]/g, ''))}
                placeholder="Quantity"
                placeholderTextColor={theme.placeholderText}
                keyboardType="number-pad"
                returnKeyType="next"
              />
            )}

            <TextInput
              style={[styles.input, { color: theme.primaryText, borderColor: theme.separator }]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Notes (optional)"
              placeholderTextColor={theme.placeholderText}
              returnKeyType="done"
              onSubmitEditing={handleSave}
            />

            <View style={styles.divider} />

            <View style={styles.reorderRow}>
              <TouchableOpacity style={styles.reorderBtn} onPress={handleMoveUp}>
                <Feather name="arrow-up" size={18} color={theme.primaryText} />
                <Text style={[styles.reorderText, { color: theme.primaryText }]}>Move Up</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.reorderBtn} onPress={handleMoveDown}>
                <Feather name="arrow-down" size={18} color={theme.primaryText} />
                <Text style={[styles.reorderText, { color: theme.primaryText }]}>Move Down</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.divider} />

            <TouchableOpacity style={styles.optionRow} onPress={handleDelete}>
              <Feather name="trash-2" size={18} color={theme.destructive} />
              <Text style={[styles.optionText, { color: theme.destructive }]}>Delete Item</Text>
            </TouchableOpacity>

            {canConvert && (
              <TouchableOpacity style={styles.optionRow} onPress={handleConvertToSubList}>
                <Feather name="layers" size={18} color={theme.accent} />
                <Text style={[styles.optionText, { color: theme.accent }]}>Convert to Sub-list</Text>
              </TouchableOpacity>
            )}

            <View style={styles.actions}>
              <TouchableOpacity style={[styles.btn, { backgroundColor: theme.sectionBackground }]} onPress={onClose}>
                <Text style={[styles.btnText, { color: theme.secondaryText }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, { backgroundColor: theme.accent }]} onPress={handleSave}>
                <Text style={[styles.btnText, { color: '#fff' }]}>Save</Text>
              </TouchableOpacity>
            </View>
            </ScrollView>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.40)' },
  sheet: {
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40,
    maxHeight: '80%',
  },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  dragArea: { paddingVertical: 8, alignSelf: 'stretch' },
  title: { fontSize: 20, fontWeight: '600', textAlign: 'center', marginBottom: 20 },
  input: { height: 44, paddingHorizontal: 12, borderWidth: 1, borderRadius: 10, fontSize: 17, marginBottom: 12, overflow: 'visible' },
  divider: { height: 0.5, backgroundColor: 'rgba(0,0,0,0.10)', marginVertical: 8 },
  reorderRow: { flexDirection: 'row', gap: 12, paddingVertical: 8 },
  reorderBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 8 },
  reorderText: { fontSize: 15, fontWeight: '500' },
  optionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 10 },
  optionText: { fontSize: 15, fontWeight: '500' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  btn: { flex: 1, height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  btnText: { fontSize: 15, fontWeight: '500' },
})
