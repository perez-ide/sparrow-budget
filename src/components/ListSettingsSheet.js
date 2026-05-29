import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, Modal, StyleSheet, ScrollView, Switch, Platform, Animated, PanResponder,
} from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { useTheme } from '../theme/colours'
import { ACCENTS } from '../theme/colours'
import { useBudgetState, useBudgetDispatch } from '../context/AppContext'
import {
  FEATURE_LABELS,
  FEATURE_DESCRIPTIONS,
  getFeatureDisplayValue,
} from '../utils/featureUtils'
import { validatePriceInput } from '../utils/money'
import { toDateString } from '../utils/calendarUtils'

const OPTIONAL_FEATURES = ['quantityField', 'subLists', 'splitCalculator', 'budgetHistory', 'budgetRollover']
const PERIOD_TYPES = ['weekly', 'fortnightly', 'monthly', 'custom']

export default function ListSettingsSheet({ visible, onClose, listId }) {
  const theme = useTheme()
  const state = useBudgetState()
  const dispatch = useBudgetDispatch()
  const list = state.lists.find(l => l.id === listId)
  const globalDefaults = state.settings.globalDefaults

  const [listName, setListName] = useState('')
  const [listColour, setListColour] = useState('')
  const [budgetVal, setBudgetVal] = useState('')

  const [showPeriodPicker, setShowPeriodPicker] = useState(false)
  const [periodType, setPeriodType] = useState('weekly')
  const [periodStart, setPeriodStart] = useState(new Date())
  const [periodEnd, setPeriodEnd] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() + 6); return d
  })
  const [showStartPicker, setShowStartPicker] = useState(false)
  const [showEndPicker, setShowEndPicker] = useState(false)

  useEffect(() => {
    if (visible && list) {
      setListName(list.name || '')
      setListColour(list.colour || '#3B6AE8')
      setBudgetVal(list.budgetCeiling != null ? (list.budgetCeiling / 100).toFixed(2) : '')
      if (list.period) {
        setPeriodType(list.period.type)
        setPeriodStart(new Date(list.period.startDate + 'T00:00:00'))
        setPeriodEnd(new Date(list.period.endDate + 'T00:00:00'))
        setShowPeriodPicker(true)
      } else {
        setShowPeriodPicker(false)
      }
    }
  }, [visible, list])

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

  if (!list) return null

  let DateTimePicker = null
  try { if (Platform.OS !== 'web') DateTimePicker = require('@react-native-community/datetimepicker').default } catch {}

  const handleSaveName = () => {
    const trimmed = listName.trim()
    if (trimmed && trimmed !== list.name) {
      dispatch({ type: 'UPDATE_LIST', payload: { id: listId, name: trimmed.charAt(0).toUpperCase() + trimmed.slice(1) } })
    }
  }

  const handleSaveBudget = () => {
    const trimmed = budgetVal.trim()
    if (trimmed) {
      dispatch({ type: 'SET_LIST_BUDGET', payload: { id: listId, budgetCeiling: Math.round(parseFloat(trimmed) * 100) } })
    } else {
      dispatch({ type: 'SET_LIST_BUDGET', payload: { id: listId, budgetCeiling: null } })
    }
  }

  const toggleFeature = (feature) => {
    const { displayValue, isCustom, globalValue } = getFeatureDisplayValue(feature, list, globalDefaults)
    dispatch({ type: 'UPDATE_FEATURE_OVERRIDE', payload: { listId, feature, value: !isCustom ? !globalValue : !displayValue } })
  }

  const resetOverrides = () => {
    dispatch({ type: 'RESET_FEATURE_OVERRIDES', payload: { listId } })
  }

  const handleSetPeriod = () => {
    const start = toDateString(periodStart)
    const end = toDateString(periodEnd)
    dispatch({ type: 'SET_PERIOD', payload: { id: listId, period: { type: periodType, startDate: start, endDate: end, recurrenceDay: periodType === 'weekly' || periodType === 'fortnightly' ? periodStart.getDay() || 7 : null } } })
    setShowStartPicker(false)
    setShowEndPicker(false)
    setShowPeriodPicker(false)
  }

  const handleRemovePeriod = () => {
    dispatch({ type: 'SET_PERIOD', payload: { id: listId, period: null } })
    setShowPeriodPicker(false)
  }

  const updateEndDate = (start, type) => {
    const s = new Date(start)
    if (type === 'weekly') { s.setDate(s.getDate() + 6); setPeriodEnd(s) }
    else if (type === 'fortnightly') { s.setDate(s.getDate() + 13); setPeriodEnd(s) }
    else if (type === 'monthly') {
      const lastDay = new Date(s.getFullYear(), s.getMonth() + 1, 0)
      setPeriodEnd(lastDay)
    }
  }

  const fmt = (d) => `${d.getDate()} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()]} ${d.getFullYear()}`

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: theme.rowBackground }]}>
        <Animated.View style={{ transform: [{ translateY }] }}>
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View style={[styles.handle, { backgroundColor: theme.secondaryText }]} />
          </View>
          <ScrollView bounces={false} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: theme.primaryText }]}>List Settings</Text>

          <TextInput
            style={[styles.input, { color: theme.primaryText, borderColor: theme.separator }]}
            value={listName} onChangeText={setListName} onBlur={handleSaveName}
            onSubmitEditing={handleSaveName} placeholder="List name"
            placeholderTextColor={theme.placeholderText} maxLength={40}
          />

          <View style={styles.colourPicker}>
            {ACCENTS.map(c => (
              <TouchableOpacity
                key={c}
                style={[styles.swatch, { backgroundColor: c }, listColour === c && { borderColor: theme.primaryText, borderWidth: 2.5 }]}
                onPress={() => { setListColour(c); dispatch({ type: 'UPDATE_LIST', payload: { id: listId, colour: c } }) }}
              />
            ))}
          </View>

          <Text style={[styles.sectionHeader, { color: theme.secondaryText }]}>BUDGET CEILING</Text>
          <TextInput
            style={[styles.input, { color: theme.primaryText, borderColor: theme.separator }]}
            value={budgetVal} onChangeText={t => setBudgetVal(validatePriceInput(t))}
            onBlur={handleSaveBudget} onSubmitEditing={handleSaveBudget}
            placeholder="Set budget ceiling" placeholderTextColor={theme.placeholderText}
            keyboardType="decimal-pad"
          />

          <Text style={[styles.sectionHeader, { color: theme.secondaryText }]}>BUDGET PERIOD</Text>
          <TouchableOpacity
            style={[styles.periodRow, { borderColor: theme.separator }]}
            onPress={() => setShowPeriodPicker(!showPeriodPicker)}
          >
            <Feather name="calendar" size={18} color={theme.secondaryText} style={{ marginRight: 10 }} />
            <Text style={[styles.periodRowText, { color: list.period ? theme.primaryText : theme.secondaryText }]}>
              {list.period ? `${fmt(new Date(list.period.startDate + 'T00:00:00'))} \u2013 ${fmt(new Date(list.period.endDate + 'T00:00:00'))}` : 'None'}
            </Text>
            <Feather name={showPeriodPicker ? 'chevron-up' : 'chevron-down'} size={18} color={theme.secondaryText} />
          </TouchableOpacity>

          {showPeriodPicker && (
            <View style={[styles.periodEditor, { backgroundColor: theme.sectionBackground }]}>
              <View style={styles.periodTypeRow}>
                {PERIOD_TYPES.map(pt => (
                  <TouchableOpacity
                    key={pt}
                    style={[styles.periodTypeBtn, { backgroundColor: periodType === pt ? theme.accent : theme.rowBackground }]}
                    onPress={() => { setPeriodType(pt); if (pt !== 'custom') updateEndDate(periodStart, pt) }}
                  >
                    <Text style={[styles.periodTypeText, { color: periodType === pt ? '#fff' : theme.primaryText, fontSize: 11 }]}>
                      {pt.charAt(0).toUpperCase() + pt.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={styles.dateRow} onPress={() => setShowStartPicker(true)}>
                <Text style={[styles.dateLabel, { color: theme.secondaryText }]}>Start</Text>
                <Text style={[styles.dateValue, { color: theme.primaryText }]}>{fmt(periodStart)}</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.dateRow} onPress={() => setShowEndPicker(true)}>
                <Text style={[styles.dateLabel, { color: theme.secondaryText }]}>End</Text>
                <Text style={[styles.dateValue, { color: theme.primaryText }]}>{fmt(periodEnd)}</Text>
              </TouchableOpacity>

              {showStartPicker && DateTimePicker && (
                <DateTimePicker
                  value={periodStart}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'compact' : 'default'}
                  onChange={(_, d) => { if (d) { setPeriodStart(d); updateEndDate(d, periodType) }; setShowStartPicker(false) }}
                />
              )}
              {showEndPicker && DateTimePicker && (
                <DateTimePicker
                  value={periodEnd}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'compact' : 'default'}
                  minimumDate={new Date(periodStart.getTime() + 86400000)}
                  onChange={(_, d) => { if (d) setPeriodEnd(d); setShowEndPicker(false) }}
                />
              )}

              <View style={styles.periodActions}>
                <TouchableOpacity style={[styles.periodBtn, { borderColor: theme.accent, borderWidth: 1 }]} onPress={handleSetPeriod}>
                  <Text style={[styles.periodBtnText, { color: theme.accent }]}>Set Period</Text>
                </TouchableOpacity>
                <TouchableOpacity style={{ paddingVertical: 8 }} onPress={handleRemovePeriod}>
                  <Text style={[styles.periodBtnText, { color: theme.destructive }]}>Remove Period</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <Text style={[styles.sectionHeader, { color: theme.secondaryText }]}>FEATURES</Text>

          {OPTIONAL_FEATURES.map(feature => {
            const { displayValue, isCustom } = getFeatureDisplayValue(feature, list, globalDefaults)
            return (
              <View key={feature} style={[styles.featureRow, { borderBottomColor: theme.separator }]}>
                <View style={styles.featureInfo}>
                  <View style={styles.featureLabelRow}>
                    <Text style={[styles.featureLabel, { color: theme.primaryText }]}>{FEATURE_LABELS[feature]}</Text>
                    {isCustom && <View style={[styles.customBadge, { backgroundColor: theme.accent }]}><Text style={styles.customBadgeText}>Custom</Text></View>}
                  </View>
                  <Text style={[styles.featureSub, { color: theme.secondaryText }]}>
                    {isCustom ? 'Overriding global default' : `Using global default (${globalDefaults[feature] ? 'On' : 'Off'})`}
                  </Text>
                </View>
                <Switch
                  value={displayValue}
                  onValueChange={() => toggleFeature(feature)}
                  trackColor={{ false: theme.separator, true: theme.accent + '60' }}
                  thumbColor={displayValue ? theme.accent : theme.tertiaryText}
                />
              </View>
            )
          })}

          <TouchableOpacity style={styles.resetRow} onPress={resetOverrides}>
            <Text style={[styles.resetText, { color: theme.secondaryText }]}>Reset to global defaults</Text>
          </TouchableOpacity>
        </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.40)' },
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 12, paddingBottom: 40, paddingHorizontal: 24, maxHeight: '90%' },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  dragArea: { paddingVertical: 8, alignSelf: 'stretch' },
  title: { fontSize: 20, fontWeight: '600', textAlign: 'center', marginBottom: 16 },
  input: { height: 44, paddingHorizontal: 12, borderWidth: 1, borderRadius: 10, fontSize: 17, marginBottom: 16, overflow: 'visible' },
  colourPicker: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginBottom: 20 },
  swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: 'transparent' },
  sectionHeader: { fontSize: 11, fontWeight: '400', letterSpacing: 0.08, marginBottom: 8, marginTop: 4 },
  periodRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 12 },
  periodRowText: { flex: 1, fontSize: 15 },
  periodEditor: { borderRadius: 12, padding: 12, marginBottom: 16 },
  periodTypeRow: { flexDirection: 'row', gap: 4, marginBottom: 12 },
  periodTypeBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  periodTypeText: { fontWeight: '500' },
  dateRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: 'rgba(0,0,0,0.06)' },
  dateLabel: { fontSize: 14 },
  dateValue: { fontSize: 14, fontWeight: '500' },
  periodActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  periodBtn: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8 },
  periodBtnText: { fontSize: 14, fontWeight: '500' },
  featureRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 0.5 },
  featureInfo: { flex: 1, marginRight: 12 },
  featureLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  featureLabel: { fontSize: 15, fontWeight: '400' },
  customBadge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  customBadgeText: { color: '#fff', fontSize: 10, fontWeight: '600' },
  featureSub: { fontSize: 12, marginTop: 2 },
  resetRow: { alignItems: 'center', paddingVertical: 16 },
  resetText: { fontSize: 15 },
})
