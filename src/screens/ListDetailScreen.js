import React, { useState, useMemo, useCallback } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  FlatList, KeyboardAvoidingView, Platform, Alert,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Feather from '@expo/vector-icons/Feather'
import * as Haptics from '../utils/haptics'
import { confirmDestructive } from '../utils/confirm'
import { useTheme } from '../theme/colours'
import { useBudgetState, useBudgetDispatch } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { isFeatureEnabled, DEFAULT_GLOBAL_DEFAULTS } from '../utils/featureUtils'
import { computeTotalSpent, computeRemaining } from '../utils/listUtils'
import { formatNaira } from '../utils/money'
import { uid } from '../utils/uuid'
import { formatDateRange, getDaysRemaining } from '../utils/calendarUtils'
import { shareCsv } from '../utils/exportCsv'
import ItemRow from '../components/ItemRow'
import SubListRow from '../components/SubListRow'
import FooterBar from '../components/FooterBar'
import Toast from '../components/Toast'
import NewListSheet from '../components/NewListSheet'
import ActionSheet from '../components/ActionSheet'
import ListSettingsSheet from '../components/ListSettingsSheet'
import SplitCalculatorSheet from '../components/SplitCalculatorSheet'
import EditItemSheet from '../components/EditItemSheet'
import ShareSheet from '../components/ShareSheet'

export default function ListDetailScreen({ route, navigation }) {
  const { listId } = route.params
  const theme = useTheme()
  const state = useBudgetState()
  const dispatch = useBudgetDispatch()
  const insets = useSafeAreaInsets()
  const { user } = useAuth()

  const list = state.lists.find(l => l.id === listId)
  const parentList = list && list.parentId ? state.lists.find(l => l.id === list.parentId) : null
  const globalDefaults = state.settings ? state.settings.globalDefaults : DEFAULT_GLOBAL_DEFAULTS
  const showQuantity = isFeatureEnabled('quantityField', list, globalDefaults)
  const showSubLists = isFeatureEnabled('subLists', list, globalDefaults)
  const showSplit = isFeatureEnabled('splitCalculator', list, globalDefaults)
  const showHistory = isFeatureEnabled('budgetHistory', list, globalDefaults)
  const showRollover = isFeatureEnabled('budgetRollover', list, globalDefaults)
  const canCreateSubList = list && list.depth < 2 && showSubLists
  const isArchived = list && list.isArchived

  const [actionSheetVisible, setActionSheetVisible] = useState(false)
  const [shareSheetVisible, setShareSheetVisible] = useState(false)
  const [newListVisible, setNewListVisible] = useState(false)
  const [newSubListVisible, setNewSubListVisible] = useState(false)
  const [listSettingsVisible, setListSettingsVisible] = useState(false)
  const [splitVisible, setSplitVisible] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [editItemVisible, setEditItemVisible] = useState(false)

  if (!list) {
    return <SafeAreaView style={[styles.container, { backgroundColor: theme.sectionBackground }]}><Text style={{ color: theme.primaryText, padding: 20 }}>List not found</Text></SafeAreaView>
  }

  const totalSpent = computeTotalSpent(listId, state.lists)
  const remaining = computeRemaining(listId, state.lists)
  const unchecked = list.items.filter(i => !i.checked).sort((a, b) => a.order - b.order)
  const checked = list.items.filter(i => i.checked).sort((a, b) => a.order - b.order)
  const subLists = showSubLists ? list.subListIds.map(sid => state.lists.find(l => l.id === sid)).filter(Boolean) : []

  const dateRange = list.period ? formatDateRange(list.period) : null
  const daysLeft = list.period ? getDaysRemaining(list.period, list.periodStatus) : null

  const mergedRows = useMemo(() => {
    const rows = []
    for (const item of unchecked) rows.push({ type: 'item', key: item.id, data: item })
    for (const sl of subLists) rows.push({ type: 'sub-list', key: sl.id, data: sl })
    return rows
  }, [unchecked, subLists])

  const handleAddItem = () => {
    const maxOrder = list.items.reduce((m, i) => Math.max(m, i.order), -1)
    dispatch({ type: 'ADD_ITEM', payload: { listId, item: { id: uid(), name: '', quantity: 1, unitPrice: 0, checked: false, order: maxOrder + 1, createdAt: new Date().toISOString(), createdBy: user?.id } } })
  }

  const handleEditItem = (item) => { setEditingItem(item); setEditItemVisible(true) }
  const handleEditSubList = (subList) => { setEditingSubList(subList); setListSettingsVisible(true) }

  const [editingSubList, setEditingSubList] = useState(null)

  const handleDeleteItem = (itemId) => {
    const item = list.items.find(i => i.id === itemId)
    dispatch({ type: 'DELETE_ITEM', payload: { listId, itemId } })
    dispatch({ type: 'PUSH_UNDO', payload: { type: 'delete-item', listId, itemId, item: item ? { ...item } : null } })
  }

  const handleDeleteSubList = (subListId) => { dispatch({ type: 'DELETE_LIST', payload: { id: subListId } }) }

  const handleCompleteList = () => {
    if (remaining > 0 && showRollover) {
      if (Platform.OS === 'web') {
        const choice = window.confirm(`You have ${formatNaira(remaining)} remaining. Roll over to a new list?\n\nOK = Roll Over, Cancel = Discard`)
        if (choice) {
          const rolloverId = uid()
          dispatch({ type: 'COMPLETE_LIST_WITH_ROLLOVER', payload: { id: listId, rolloverListId: rolloverId, rolloverName: list.name + ' (Rollover)', rolloverAmount: remaining, colour: list.colour, period: list.period ? { ...list.period, startDate: null, endDate: null } : null } })
        } else {
          dispatch({ type: 'ARCHIVE_LIST', payload: { id: listId } })
        }
        Haptics.notificationSuccess()
        navigation.goBack()
        return
      }
      Alert.alert('Complete List', `You have ${formatNaira(remaining)} remaining. Roll over to a new list?`, [
        { text: 'Discard', style: 'destructive', onPress: () => { dispatch({ type: 'ARCHIVE_LIST', payload: { id: listId } }); Haptics.notificationSuccess(); navigation.goBack() } },
        { text: 'Roll Over', onPress: () => { const rolloverId = uid(); dispatch({ type: 'COMPLETE_LIST_WITH_ROLLOVER', payload: { id: listId, rolloverListId: rolloverId, rolloverName: list.name + ' (Rollover)', rolloverAmount: remaining, colour: list.colour, period: list.period ? { ...list.period, startDate: null, endDate: null } : null } }); Haptics.notificationSuccess(); navigation.goBack() } },
        { text: 'Cancel', style: 'cancel' },
      ])
    } else {
      dispatch({ type: 'ARCHIVE_LIST', payload: { id: listId } })
      Haptics.notificationSuccess()
      navigation.goBack()
    }
  }

  const handleReopenList = () => {
    dispatch({ type: 'UNARCHIVE_LIST', payload: { id: listId } })
    Haptics.notificationSuccess()
  }

  const collabOptions = user
    ? [
        { label: 'Share', icon: 'users', onPress: () => setShareSheetVisible(true) },
        { label: 'History', icon: 'clock', onPress: () => navigation.navigate('History', { listId }) },
      ]
    : []

  const actionSheetOptions = isArchived
    ? [
        ...collabOptions,
        { label: 'Reopen List', icon: 'rotate-ccw', onPress: handleReopenList },
        { label: 'Export CSV', icon: 'download', onPress: () => shareCsv(list, state.lists) },
        { label: 'Delete List', icon: 'trash-2', destructive: true, onPress: () => confirmDestructive('Delete List', 'Are you sure?', 'Delete', () => { dispatch({ type: 'DELETE_LIST', payload: { id: listId } }); Haptics.notificationWarning(); navigation.goBack() }) },
      ]
    : [
        ...collabOptions,
        { label: 'List Settings', icon: 'settings', onPress: () => setListSettingsVisible(true) },
        { label: 'Export CSV', icon: 'download', onPress: () => shareCsv(list, state.lists) },
        ...(showHistory ? [{ label: 'Complete List', icon: 'check-circle', onPress: handleCompleteList }] : []),
        { label: 'Delete List', icon: 'trash-2', destructive: true, onPress: () => confirmDestructive('Delete List', 'Are you sure?', 'Delete', () => { dispatch({ type: 'DELETE_LIST', payload: { id: listId } }); Haptics.notificationWarning(); navigation.goBack() }) },
      ]

  const renderRow = useCallback(({ item }) => {
    if (item.type === 'sub-list') {
      return <SubListRow subList={item.data} parentListId={listId} onPress={() => navigation.push('Detail', { listId: item.data.id })} onEdit={() => handleEditSubList(item.data)} onDelete={handleDeleteSubList} />
    }
    return <ItemRow item={item.data} listId={listId} onEdit={handleEditItem} onDelete={handleDeleteItem} />
  }, [listId, navigation])

  const HeaderComponent = useMemo(() => (
    <View>
      <View style={[styles.header, { paddingHorizontal: 20 }]}>
        {parentList && <Text style={[styles.breadcrumb, { color: theme.secondaryText }]}>{parentList.name}</Text>}
        <Text style={[styles.listName, { color: theme.primaryText }]}>{list.name}</Text>
        <Text style={[styles.totalSpent, { color: theme.secondaryText }]}>{formatNaira(totalSpent)} allocated</Text>
        {isArchived && <Text style={[styles.archivedLabel, { color: theme.secondaryText }]}>Archived</Text>}
        {dateRange && <Text style={[styles.period, { color: theme.secondaryText }]}>{dateRange}{daysLeft ? ' \u00B7 ' + daysLeft : ''}</Text>}
      </View>
      {mergedRows.length === 0 && checked.length === 0 && (
        <View style={styles.emptySection}><Text style={[styles.emptyText, { color: theme.secondaryText }]}>List is empty</Text></View>
      )}
      {mergedRows.length === 0 && checked.length > 0 && (
        <View style={styles.allDone}><Text style={[styles.allDoneText, { color: theme.secondaryText }]}>Nothing left to buy</Text></View>
      )}
    </View>
  ), [list, parentList, theme, totalSpent, dateRange, daysLeft, mergedRows, checked.length, isArchived])

  const FooterComponent = useMemo(() => {
    if (checked.length === 0) return null
    return (
      <View>
        <Text style={[styles.completedHeader, { color: theme.secondaryText, borderTopColor: theme.separator }]}>COMPLETED</Text>
        {checked.map(item => <ItemRow key={item.id} item={item} listId={listId} onEdit={handleEditItem} />)}
      </View>
    )
  }, [checked, listId, theme])

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.sectionBackground }]}>
      <View style={[styles.nav, { paddingTop: insets.top, backgroundColor: theme.sectionBackground }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="chevron-left" size={22} color={theme.accent} />
          <Text style={[styles.backText, { color: theme.accent }]}>Back</Text>
        </TouchableOpacity>
        <View style={styles.navRight}>
          {showSplit && !isArchived && (
            <TouchableOpacity style={styles.navIconBtn} onPress={() => setSplitVisible(true)}>
              <Feather name="share-2" size={20} color={theme.primaryText} />
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.navIconBtn} onPress={() => setActionSheetVisible(true)}>
            <Feather name="more-horizontal" size={22} color={theme.primaryText} />
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <FlatList
          data={mergedRows}
          keyExtractor={item => item.key}
          renderItem={renderRow}
          ListHeaderComponent={HeaderComponent}
          ListFooterComponent={FooterComponent}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />

        {!isArchived && (
          <View style={styles.addButtons}>
            <TouchableOpacity style={[styles.addItemBtn, { borderColor: theme.separator }]} onPress={handleAddItem}>
              <Feather name="plus" size={16} color={theme.accent} style={{ marginRight: 6 }} />
              <Text style={[styles.addItemText, { color: theme.accent }]}>New Item</Text>
            </TouchableOpacity>
            {canCreateSubList && (
              <TouchableOpacity style={[styles.addSubBtn, { borderColor: theme.separator }]} onPress={() => setNewSubListVisible(true)}>
                <Feather name="layers" size={16} color={theme.secondaryText} style={{ marginRight: 6 }} />
                <Text style={[styles.addSubText, { color: theme.secondaryText }]}>New Sub-list</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {!isArchived && <FooterBar listId={listId} accent={list.colour} />}
      </KeyboardAvoidingView>

      <Toast />
      <ActionSheet visible={actionSheetVisible} onClose={() => setActionSheetVisible(false)} options={actionSheetOptions} title={list.name} />
      <NewListSheet visible={newListVisible} onClose={() => setNewListVisible(false)} />
      <NewListSheet visible={newSubListVisible} onClose={() => setNewSubListVisible(false)} parentListId={listId} depth={list.depth + 1} />
      <ListSettingsSheet visible={listSettingsVisible} onClose={() => setListSettingsVisible(false)} listId={listId} />
      <SplitCalculatorSheet visible={splitVisible} onClose={() => setSplitVisible(false)} listId={listId} />
      <EditItemSheet visible={editItemVisible} onClose={() => setEditItemVisible(false)} listId={listId} item={editingItem} />
      <ShareSheet visible={shareSheetVisible} onClose={() => setShareSheetVisible(false)} listId={listId} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, paddingHorizontal: 16, paddingBottom: 10 },
  backBtn: { flexDirection: 'row', alignItems: 'center' },
  backText: { fontSize: 13, marginLeft: 2 },
  navRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  navIconBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  header: { paddingTop: 4, paddingBottom: 16 },
  breadcrumb: { fontSize: 9, marginBottom: 2 },
  listName: { fontSize: 30, fontWeight: '700', letterSpacing: -0.5 },
  totalSpent: { fontSize: 13, marginTop: 4 },
  archivedLabel: { fontSize: 9, marginTop: 2, fontStyle: 'italic' },
  period: { fontSize: 9, marginTop: 2 },
  scrollContent: { paddingBottom: 16 },
  emptySection: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 13 },
  allDone: { paddingVertical: 30, alignItems: 'center' },
  allDoneText: { fontSize: 13 },
  completedHeader: { fontSize: 8, fontWeight: '500', letterSpacing: 0.5, paddingHorizontal: 20, paddingVertical: 8, borderTopWidth: 0.5, marginTop: 4 },
  addButtons: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingVertical: 8 },
  addItemBtn: { flexDirection: 'row', alignItems: 'center', height: 44, paddingHorizontal: 16, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed' },
  addItemText: { fontSize: 11, fontWeight: '500' },
  addSubBtn: { flexDirection: 'row', alignItems: 'center', height: 44, paddingHorizontal: 16, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed' },
  addSubText: { fontSize: 11, fontWeight: '500' },
})
