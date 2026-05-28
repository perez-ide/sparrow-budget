import React, { useState, useMemo, useRef, useEffect } from 'react'
import {
  View, Text, TouchableOpacity, Modal, StyleSheet, ScrollView, Animated, PanResponder,
} from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import * as Clipboard from 'expo-clipboard'
import { useTheme } from '../theme/colours'
import { useBudgetState } from '../context/AppContext'
import { computeTotalSpent } from '../utils/listUtils'
import { formatNaira } from '../utils/money'

export default function SplitCalculatorSheet({ visible, onClose, listId }) {
  const theme = useTheme()
  const state = useBudgetState()
  const list = state.lists.find(l => l.id === listId)
  const [splitCheckedOnly, setSplitCheckedOnly] = useState(false)
  const [numPeople, setNumPeople] = useState(2)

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

  const totalSpent = useMemo(() => {
    if (!list) return 0
    const rawTotal = computeTotalSpent(listId, state.lists)
    if (!splitCheckedOnly) return rawTotal
    return list.items.filter(i => i.checked).reduce((sum, i) => sum + i.quantity * i.unitPrice, 0)
  }, [list, listId, state.lists, splitCheckedOnly])

  const perPerson = useMemo(() => {
    if (numPeople <= 0) return { base: 0, remainder: 0, numPeople: 0 }
    const base = Math.floor(totalSpent / numPeople)
    const remainder = totalSpent - base * numPeople
    return { base, remainder, numPeople }
  }, [totalSpent, numPeople])

  const copyToClipboard = async () => {
    const summary = `${splitCheckedOnly ? 'Split (checked items only)' : 'Split (all items)'}: ${formatNaira(totalSpent)} among ${numPeople}\n`
    if (perPerson.remainder > 0) {
      await Clipboard.setStringAsync(summary + `1 person pays: ${formatNaira(perPerson.base + perPerson.remainder)}\n${perPerson.numPeople - 1} people pay: ${formatNaira(perPerson.base)}`)
    } else {
      await Clipboard.setStringAsync(summary + `Each person pays: ${formatNaira(perPerson.base)}`)
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: theme.rowBackground }]}>
        <Animated.View style={{ transform: [{ translateY }] }}>
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View style={[styles.handle, { backgroundColor: theme.secondaryText }]} />
          </View>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: theme.primaryText }]}>Split Calculator</Text>

          <TouchableOpacity style={[styles.toggleRow, { borderBottomColor: theme.separator }]} onPress={() => setSplitCheckedOnly(!splitCheckedOnly)}>
            <Text style={[styles.toggleLabel, { color: theme.primaryText }]}>Split checked items only</Text>
            <View style={[styles.toggleBtn, { backgroundColor: splitCheckedOnly ? theme.accent : theme.iconChipBg }]}>
              <View style={[styles.toggleKnob, splitCheckedOnly && { alignSelf: 'flex-end' }, { backgroundColor: splitCheckedOnly ? '#fff' : theme.secondaryText }]} />
            </View>
          </TouchableOpacity>

          <Text style={[styles.sectionLabel, { color: theme.secondaryText }]}>NUMBER OF PEOPLE</Text>
          <View style={styles.stepper}>
            <TouchableOpacity style={[styles.stepperBtn, { backgroundColor: theme.iconChipBg }]} onPress={() => setNumPeople(Math.max(2, numPeople - 1))}>
              <Feather name="minus" size={20} color={theme.primaryText} />
            </TouchableOpacity>
            <Text style={[styles.stepperValue, { color: theme.primaryText }]}>{numPeople}</Text>
            <TouchableOpacity style={[styles.stepperBtn, { backgroundColor: theme.iconChipBg }]} onPress={() => setNumPeople(Math.min(10, numPeople + 1))}>
              <Feather name="plus" size={20} color={theme.primaryText} />
            </TouchableOpacity>
          </View>

          <View style={[styles.resultBox, { backgroundColor: theme.sectionBackground }]}>
            <Text style={[styles.resultLabel, { color: theme.secondaryText }]}>Total to split</Text>
            <Text style={[styles.resultAmount, { color: theme.primaryText }]}>{formatNaira(totalSpent)}</Text>
            {perPerson.remainder > 0 ? (
              <>
                <Text style={[styles.perPersonLabel, { color: theme.secondaryText, marginTop: 12 }]}>1 person pays</Text>
                <Text style={[styles.perPersonAmount, { color: theme.primaryText }]}>{formatNaira(perPerson.base + perPerson.remainder)}</Text>
                <Text style={[styles.perPersonLabel, { color: theme.secondaryText }]}>{perPerson.numPeople - 1} people pay</Text>
                <Text style={[styles.perPersonAmount, { color: theme.primaryText }]}>{formatNaira(perPerson.base)}</Text>
              </>
            ) : (
              <>
                <Text style={[styles.perPersonLabel, { color: theme.secondaryText, marginTop: 12 }]}>Each person pays</Text>
                <Text style={[styles.perPersonAmount, { color: theme.primaryText }]}>{formatNaira(perPerson.base)}</Text>
              </>
            )}
          </View>

          <TouchableOpacity style={[styles.copyBtn, { backgroundColor: theme.accent }]} onPress={copyToClipboard}>
            <Feather name="copy" size={16} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.copyText}>Copy</Text>
          </TouchableOpacity>
        </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.40)' },
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 12, paddingBottom: 40, paddingHorizontal: 24 },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  dragArea: { paddingVertical: 8, alignSelf: 'stretch' },
  title: { fontSize: 20, fontWeight: '600', textAlign: 'center', marginBottom: 20 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 0.5, marginBottom: 16 },
  toggleLabel: { fontSize: 15, fontWeight: '400' },
  toggleBtn: { width: 44, height: 24, borderRadius: 12, padding: 2, justifyContent: 'center' },
  toggleKnob: { width: 20, height: 20, borderRadius: 10 },
  sectionLabel: { fontSize: 11, fontWeight: '400', letterSpacing: 0.08, marginBottom: 8 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, marginBottom: 24 },
  stepperBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  stepperValue: { fontSize: 28, fontWeight: '500', fontVariant: ['tabular-nums'], minWidth: 40, textAlign: 'center' },
  resultBox: { borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 20 },
  resultLabel: { fontSize: 12, marginBottom: 4 },
  resultAmount: { fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
  perPersonLabel: { fontSize: 12, marginTop: 4 },
  perPersonAmount: { fontSize: 18, fontWeight: '600', fontVariant: ['tabular-nums'], marginBottom: 2 },
  copyBtn: { flexDirection: 'row', height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  copyText: { color: '#fff', fontSize: 15, fontWeight: '500' },
})
