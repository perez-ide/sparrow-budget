import React, { useState, useMemo, useRef, useEffect } from 'react'
import {
  View, Text, TouchableOpacity, Modal, StyleSheet, ScrollView, Animated, PanResponder,
} from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { useTheme } from '../theme/colours'
import { useBudgetState } from '../context/AppContext'
import { exportCsv } from '../utils/exportCsv'

export default function ExportSheet({ visible, onClose }) {
  const theme = useTheme()
  const state = useBudgetState()

  const [selected, setSelected] = useState(new Set())

  const allLists = useMemo(() => state.lists.filter(l => !l.isArchived), [state.lists])

  useEffect(() => {
    if (visible) setSelected(new Set())
  }, [visible])

  const toggle = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const selectAll = () => setSelected(new Set(allLists.map(l => l.id)))
  const deselectAll = () => setSelected(new Set())

  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const translateY = useRef(new Animated.Value(0)).current
  const panResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 5,
    onPanResponderMove: (_, g) => { if (g.dy > 0) translateY.setValue(g.dy) },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 60) onCloseRef.current()
      else Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start()
    },
  })).current

  useEffect(() => { if (visible) translateY.setValue(0) }, [visible])

  const handleExport = async () => {
    if (selected.size === 0) return
    await exportCsv(state.lists, [...selected], state.lists)
    onClose()
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: theme.rowBackground }]}>
        <Animated.View style={{ transform: [{ translateY }] }}>
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View style={[styles.handle, { backgroundColor: theme.secondaryText }]} />
          </View>
          <Text style={[styles.title, { color: theme.primaryText }]}>Export CSV</Text>

          <View style={styles.bulkRow}>
            <TouchableOpacity style={styles.bulkBtn} onPress={selectAll}>
              <Text style={[styles.bulkText, { color: theme.accent }]}>Select All</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.bulkBtn} onPress={deselectAll}>
              <Text style={[styles.bulkText, { color: theme.accent }]}>Deselect All</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.listScroll} showsVerticalScrollIndicator={false}>
            {allLists.map(list => {
              const depthLabel = list.depth === 0 ? 'List' : list.depth === 1 ? 'Sub-list' : 'Sub-sub'
              const parent = list.parentId ? state.lists.find(l => l.id === list.parentId) : null
              return (
                <TouchableOpacity
                  key={list.id}
                  style={[styles.row, { borderBottomColor: theme.separator }]}
                  onPress={() => toggle(list.id)}
                >
                  <View style={[styles.checkbox, selected.has(list.id) && { backgroundColor: list.colour, borderColor: list.colour }]}>
                    {selected.has(list.id) && <Feather name="check" size={12} color="#fff" />}
                  </View>
                  <View style={styles.rowInfo}>
                    <Text style={[styles.rowName, { color: theme.primaryText }]} numberOfLines={1}>{list.name}</Text>
                    <Text style={[styles.rowSub, { color: theme.secondaryText }]}>
                      {depthLabel}{parent ? ` \u00B7 in ${parent.name}` : ''} \u00B7 {list.items.length} item{list.items.length !== 1 ? 's' : ''}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => toggle(list.id)} style={styles.checkHit} />
                </TouchableOpacity>
              )
            })}
          </ScrollView>

          <TouchableOpacity
            style={[styles.exportBtn, { backgroundColor: selected.size === 0 ? theme.iconChipBg : theme.accent }]}
            onPress={handleExport}
            disabled={selected.size === 0}
          >
            <Feather name="download" size={16} color={selected.size === 0 ? theme.tertiaryText : '#fff'} style={{ marginRight: 6 }} />
            <Text style={[styles.exportText, { color: selected.size === 0 ? theme.tertiaryText : '#fff' }]}>
              Export {selected.size > 0 ? `(${selected.size} selected)` : ''}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.40)' },
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 12, paddingBottom: 40, paddingHorizontal: 24, maxHeight: '85%' },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  dragArea: { paddingVertical: 8, alignSelf: 'stretch' },
  title: { fontSize: 20, fontWeight: '600', textAlign: 'center', marginBottom: 12 },
  bulkRow: { flexDirection: 'row', justifyContent: 'center', gap: 24, marginBottom: 12 },
  bulkBtn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  bulkText: { fontSize: 14, fontWeight: '500' },
  listScroll: { maxHeight: 320 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 0.5 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: '#C7C7CC', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  rowInfo: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: '500' },
  rowSub: { fontSize: 12, marginTop: 2 },
  checkHit: { padding: 8 },
  exportBtn: { flexDirection: 'row', height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 16 },
  exportText: { fontSize: 16, fontWeight: '600' },
})
