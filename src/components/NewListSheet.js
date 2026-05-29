import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, Modal, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Animated, PanResponder,
} from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { useTheme } from '../theme/colours'
import { ACCENTS, DEFAULT_COLOUR } from '../theme/colours'
import { uid } from '../utils/uuid'
import { validatePriceInput } from '../utils/money'
import { useBudgetState, useBudgetDispatch } from '../context/AppContext'

export default function NewListSheet({ visible, onClose, existingList, parentListId, depth, initialBudget }) {
  const theme = useTheme()
  const state = useBudgetState()
  const dispatch = useBudgetDispatch()
  const [name, setName] = useState('')
  const [colour, setColour] = useState(DEFAULT_COLOUR)
  const [budget, setBudget] = useState('')
  const inputRef = useRef(null)
  const isSubList = parentListId != null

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

  useEffect(() => {
    if (visible) {
      setName(existingList ? existingList.name : '')
      setColour(existingList ? existingList.colour : DEFAULT_COLOUR)
      if (existingList && existingList.budgetCeiling != null) {
        setBudget((existingList.budgetCeiling / 100).toFixed(2))
      } else if (initialBudget != null) {
        setBudget((initialBudget / 100).toFixed(2))
      } else {
        setBudget('')
      }
      setTimeout(() => inputRef.current?.focus(), 200)
    }
  }, [visible, existingList, initialBudget])

  const handleSave = () => {
    const trimmed = name.trim()
    if (!trimmed) { inputRef.current?.focus(); return }
    const cap = trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
    const budgetKobo = budget.trim() ? Math.round(parseFloat(budget.trim()) * 100) : null

    if (existingList) {
      dispatch({ type: 'UPDATE_LIST', payload: { id: existingList.id, name: cap, colour, budgetCeiling: budgetKobo } })
    } else {
      dispatch({ type: 'ADD_LIST', payload: { id: uid(), name: cap, colour, budgetCeiling: budgetKobo, depth: depth || 0, parentId: parentListId || null } })
    }
    onClose()
  }

  const handleDelete = () => {
    if (existingList) { dispatch({ type: 'DELETE_LIST', payload: { id: existingList.id } }); onClose() }
  }

  const handleMoveUp = () => {
    if (!existingList) return
    const roots = state.lists.filter(l => !l.isArchived && l.depth === 0)
    const idx = roots.findIndex(l => l.id === existingList.id)
    if (idx <= 0) return
    const ids = roots.map(l => l.id)
    ;[ids[idx], ids[idx - 1]] = [ids[idx - 1], ids[idx]]
    const reordered = ids.map(id => state.lists.find(l => l.id === id))
    const remaining = state.lists.filter(l => ids.indexOf(l.id) === -1)
    dispatch({ type: 'REORDER_LISTS', payload: { lists: [...reordered, ...remaining] } })
    onClose()
  }

  const handleMoveDown = () => {
    if (!existingList) return
    const roots = state.lists.filter(l => !l.isArchived && l.depth === 0)
    const idx = roots.findIndex(l => l.id === existingList.id)
    if (idx < 0 || idx >= roots.length - 1) return
    const ids = roots.map(l => l.id)
    ;[ids[idx], ids[idx + 1]] = [ids[idx + 1], ids[idx]]
    const reordered = ids.map(id => state.lists.find(l => l.id === id))
    const remaining = state.lists.filter(l => ids.indexOf(l.id) === -1)
    dispatch({ type: 'REORDER_LISTS', payload: { lists: [...reordered, ...remaining] } })
    onClose()
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: theme.rowBackground }]}>
          <Animated.View style={{ transform: [{ translateY }] }}>
            <View {...panResponder.panHandlers} style={styles.dragArea}>
              <View style={[styles.handle, { backgroundColor: theme.secondaryText }]} />
            </View>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
            <Text style={[styles.title, { color: theme.primaryText }]}>
              {existingList ? 'Edit List' : isSubList ? 'New Sub-list' : 'New List'}
            </Text>

            <TextInput
              ref={inputRef}
              style={[styles.input, { color: theme.primaryText, borderColor: theme.separator }]}
              value={name}
              onChangeText={setName}
              placeholder="List name"
              placeholderTextColor={theme.placeholderText}
              maxLength={40}
              returnKeyType="next"
            />

            <Text style={[styles.sectionLabel, { color: theme.secondaryText }]}>BUDGET CEILING</Text>
            <TextInput
              style={[styles.input, { color: theme.primaryText, borderColor: theme.separator }]}
              value={budget}
              onChangeText={t => setBudget(validatePriceInput(t))}
              placeholder="Optional"
              placeholderTextColor={theme.placeholderText}
              keyboardType="decimal-pad"
              returnKeyType="done"
            />

            <Text style={[styles.sectionLabel, { color: theme.secondaryText }]}>COLOUR</Text>
            <View style={styles.colourPicker}>
              {ACCENTS.map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.swatch, { backgroundColor: c }, colour === c && { borderColor: theme.primaryText, borderWidth: 2.5 }]}
                  onPress={() => setColour(c)}
                />
              ))}
            </View>

            {existingList && (
              <>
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
                <TouchableOpacity style={styles.deleteRow} onPress={handleDelete}>
                  <Feather name="trash-2" size={16} color={theme.destructive} />
                  <Text style={[styles.deleteText, { color: theme.destructive }]}> Delete List</Text>
                </TouchableOpacity>
              </>
            )}

            <View style={styles.actions}>
              <TouchableOpacity style={[styles.btn, { backgroundColor: theme.sectionBackground }]} onPress={onClose}>
                <Text style={[styles.btnText, { color: theme.secondaryText }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.primaryBtn, { backgroundColor: theme.accent }]} onPress={handleSave}>
                <Text style={[styles.btnText, styles.primaryText]}>{existingList ? 'Save' : 'Create'}</Text>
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
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40, maxHeight: '85%' },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  dragArea: { paddingVertical: 8, alignSelf: 'stretch' },
  title: { fontSize: 20, fontWeight: '600', textAlign: 'center', marginBottom: 20 },
  sectionLabel: { fontSize: 11, fontWeight: '400', letterSpacing: 0.08, marginBottom: 6, marginTop: 4 },
  input: { height: 44, paddingHorizontal: 10, borderWidth: 1, borderRadius: 10, fontSize: 17, marginBottom: 16, overflow: 'visible' },
  colourPicker: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginBottom: 20 },
  swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: 'transparent' },
  deleteRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 16, paddingVertical: 8 },
  reorderRow: { flexDirection: 'row', gap: 12, paddingVertical: 8 },
  reorderBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 8 },
  reorderText: { fontSize: 15, fontWeight: '500' },
  deleteText: { fontSize: 15, fontWeight: '500' },
  actions: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  primaryBtn: {},
  btnText: { fontSize: 15, fontWeight: '500' },
  primaryText: { color: '#fff' },
})
