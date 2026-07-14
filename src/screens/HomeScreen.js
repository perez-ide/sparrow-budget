import React, { useState, useMemo, useRef, useEffect } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  SafeAreaView, FlatList, Animated, Easing,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Feather from '@expo/vector-icons/Feather'
import * as Haptics from '../utils/haptics'
import { confirm } from '../utils/confirm'
import { useTheme } from '../theme/colours'
import { useBudgetState, useBudgetDispatch } from '../context/AppContext'
import { useSyncStatus } from '../context/SyncContext'
import { isFeatureEnabled } from '../utils/featureUtils'
import { computeTotalSpent } from '../utils/listUtils'
import { formatNaira } from '../utils/money'
import DashboardCard from '../components/DashboardCard'
import SearchBar from '../components/SearchBar'
import ListCard from '../components/ListCard'
import NewListSheet from '../components/NewListSheet'
import ActionSheet from '../components/ActionSheet'

const ListHeader = React.memo(({ search, onSearchChange }) => (
  <View>
    <DashboardCard />
    <SearchBar value={search} onChangeText={onSearchChange} />
  </View>
))

export default function HomeScreen({ navigation }) {
  const theme = useTheme()
  const state = useBudgetState()
  const dispatch = useBudgetDispatch()
  const insets = useSafeAreaInsets()

  const [search, setSearch] = useState('')
  const [modalVisible, setModalVisible] = useState(false)
  const [editList, setEditList] = useState(null)
  const [actionList, setActionList] = useState(null)

  const syncStatus = useSyncStatus()
  const spinAnim = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (syncStatus.status === 'syncing') {
      const loop = Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: false,
        })
      )
      loop.start()
      return () => loop.stop()
    } else {
      spinAnim.setValue(0)
    }
  }, [syncStatus.status, spinAnim])

  const globalDefaults = state.settings.globalDefaults
  const showHistory = isFeatureEnabled('budgetHistory', null, globalDefaults)

  const activeLists = useMemo(() => {
    let lists = state.lists.filter(l => !l.isArchived && l.depth === 0)
    if (search.trim()) {
      const q = search.toLowerCase()
      lists = lists.filter(l => l.name.toLowerCase().includes(q) || l.items.some(i => i.name.toLowerCase().includes(q)))
    }
    return lists
  }, [state.lists, search])

  const subListsByParent = useMemo(() => {
    const map = {}
    for (const sl of state.lists) {
      if (sl.isArchived || sl.depth === 0) continue
      if (search.trim()) {
        const q = search.toLowerCase()
        if (!sl.name.toLowerCase().includes(q) && !sl.items.some(i => i.name.toLowerCase().includes(q))) continue
      }
      if (!map[sl.parentId]) map[sl.parentId] = []
      map[sl.parentId].push(sl)
    }
    return map
  }, [state.lists, search])

  const displayData = useMemo(() => {
    const result = []
    for (const root of activeLists) {
      result.push({ type: 'root', key: root.id, data: root })
      const subs = subListsByParent[root.id]
      if (subs && subs.length > 0) {
        subs.forEach((sl, i) => {
          result.push({ type: 'sub', key: sl.id, data: sl, isLast: i === subs.length - 1 })
        })
      }
    }
    return result
  }, [activeLists, subListsByParent])

  const recentlyCompleted = useMemo(() => {
    if (!showHistory) return []
    return state.lists.filter(l => l.isArchived && l.depth === 0 && l.completedAt)
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt)).slice(0, 5)
  }, [state.lists, showHistory])

  const openList = (list) => navigation.navigate('Detail', { listId: list.id })
  const openNewList = () => { setEditList(null); setModalVisible(true) }
  const openEditList = (list) => { setEditList(list); setModalVisible(true) }

  const handleDeleteList = (list) => {
    confirm('Delete List', `Delete "${list.name}"? This cannot be undone.`, () => {
      Haptics.notificationWarning()
      const listData = { ...list, items: list.items.map(i => ({ ...i })), subListIds: [...list.subListIds] }
      dispatch({ type: 'PUSH_UNDO', payload: { type: 'delete-list', list: listData } })
      dispatch({ type: 'DELETE_LIST', payload: { id: list.id } })
    })
  }

  const handleArchiveList = (list) => {
    dispatch({ type: 'ARCHIVE_LIST', payload: { id: list.id } })
    Haptics.notificationSuccess()
  }

  const actionSheetOptions = useMemo(() => {
    if (!actionList) return []
    const opts = [
      { label: 'Edit', icon: 'edit-2', onPress: () => openEditList(actionList) },
    ]
    if (showHistory) {
      opts.push({ label: 'Archive', icon: 'archive', onPress: () => handleArchiveList(actionList) })
    }
    opts.push({ label: 'Delete', icon: 'trash-2', destructive: true, onPress: () => handleDeleteList(actionList) })
    return opts
  }, [actionList, showHistory])

  const renderItem = (item) => {
    if (item.type === 'sub') {
      const subColour = item.data.colour
      return (
        <View style={[styles.subRowWrapper, item.isLast && { marginBottom: 12 }]}>
          <TouchableOpacity
            style={[styles.subRow, { backgroundColor: subColour + '14', borderLeftColor: subColour }]}
            onPress={() => navigation.navigate('Detail', { listId: item.data.id })}
            activeOpacity={0.7}
          >
            <View style={styles.subMeta}>
              <Text style={[styles.subName, { color: theme.primaryText }]} numberOfLines={1}>{item.data.name}</Text>
              <Text style={[styles.subAmount, { color: theme.secondaryText }]}>{formatNaira(computeTotalSpent(item.data.id, state.lists))}</Text>
            </View>
            <Feather name="chevron-right" size={14} color={theme.secondaryText} />
          </TouchableOpacity>
        </View>
      )
    }
    return (
      <ListCard
        list={item.data}
        onPress={() => openList(item.data)}
        onLongPress={() => setActionList(item.data)}
      />
    )
  }

  const RecentlyCompleted = useMemo(() => {
    if (recentlyCompleted.length === 0) return null
    return (
      <View style={{ marginTop: 12 }}>
        <Text style={[styles.sectionLabel, { color: theme.secondaryText }]}>RECENTLY COMPLETED</Text>
        {recentlyCompleted.map(archived => {
          const spent = computeTotalSpent(archived.id, state.lists)
          const date = new Date(archived.completedAt)
          const dateStr = date.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
          return (
            <TouchableOpacity
              key={archived.id}
              style={[styles.archivedRow, { backgroundColor: theme.cardBackground, borderColor: theme.separator }]}
              onPress={() => navigation.navigate('Detail', { listId: archived.id })}
            >
              <View style={[styles.archivedDot, { backgroundColor: archived.colour }]} />
              <View style={styles.archivedInfo}>
                <Text style={[styles.archivedName, { color: theme.primaryText }]}>{archived.name}</Text>
                <Text style={[styles.archivedDate, { color: theme.secondaryText }]}>{dateStr}</Text>
              </View>
              <Text style={[styles.archivedAmount, { color: theme.secondaryText }]}>{formatNaira(spent)}</Text>
            </TouchableOpacity>
          )
        })}
      </View>
    )
  }, [recentlyCompleted, theme, state.lists, navigation])

  const EmptyState = useMemo(() => (
    <View style={[styles.empty, { paddingBottom: 100, flex: 1 }]}>
      <Feather name="clipboard" size={40} color={theme.placeholderText} />
      {search.trim() ? (
        <Text style={[styles.emptyTitle, { color: theme.secondaryText }]}>No results found</Text>
      ) : (
        <>
          <Text style={[styles.emptyTitle, { color: theme.primaryText }]}>Welcome to Sparrow</Text>
          <Text style={[styles.emptySubtitle, { color: theme.secondaryText }]}>Create your first budget list to get started</Text>
        </>
      )}
    </View>
  ), [search, theme])

  return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.sectionBackground }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Text style={[styles.title, { color: theme.primaryText }]}>Sparrow</Text>
        <View style={styles.headerActions}>
          {syncStatus.status !== 'idle' && (
            <SyncIcon status={syncStatus.status} spinAnim={spinAnim} theme={theme} />
          )}
          <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.navigate('Calendar')} accessibilityLabel="Calendar" accessibilityRole="button">
            <Feather name="calendar" size={22} color={theme.primaryText} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.navigate('Settings')} accessibilityLabel="Settings" accessibilityRole="button">
            <Feather name="settings" size={22} color={theme.primaryText} />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={displayData}
        keyExtractor={item => item.key}
        ListHeaderComponent={<ListHeader search={search} onSearchChange={setSearch} />}
        ListFooterComponent={RecentlyCompleted}
        ListEmptyComponent={EmptyState}
        renderItem={({ item }) => renderItem(item)}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onRefresh={() => dispatch({ type: 'CHECK_EXPIRED_PERIODS' })}
        refreshing={false}
      />

      <TouchableOpacity style={[styles.fab, { bottom: insets.bottom + 24, backgroundColor: theme.accentDeep }]} onPress={openNewList} activeOpacity={0.8} accessibilityLabel="Create new list" accessibilityRole="button">
        <Feather name="plus" size={24} color="#fff" />
      </TouchableOpacity>

      <ActionSheet
        visible={actionList != null}
        onClose={() => setActionList(null)}
        options={actionSheetOptions}
        title={actionList?.name}
      />
      <NewListSheet visible={modalVisible} onClose={() => setModalVisible(false)} existingList={editList} />
    </SafeAreaView>
  )
}

function SyncIcon({ status, spinAnim, theme }) {
  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  })

  if (status === 'syncing') {
    return (
      <Animated.View style={{ transform: [{ rotate: spin }] }}>
        <Feather name="refresh-cw" size={16} color={theme.accent} />
      </Animated.View>
    )
  }

  if (status === 'synced') {
    return <Feather name="cloud" size={16} color={theme.accent} />
  }

  if (status === 'error') {
    return <Feather name="cloud-off" size={16} color={theme.destructive} />
  }

  return null
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12 },
  title: { fontSize: 30, fontWeight: '700', letterSpacing: -0.5 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  list: { paddingTop: 8, paddingBottom: 100 },
  empty: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40, gap: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '600', textAlign: 'center' },
  emptySubtitle: { fontSize: 11, textAlign: 'center' },
  fab: { position: 'absolute', alignSelf: 'center', width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center' },
  sectionLabel: { fontSize: 7, fontWeight: '400', letterSpacing: 0.08, paddingHorizontal: 20, paddingVertical: 8, marginTop: 8 },
  subRowWrapper: { marginLeft: 40, marginBottom: 4, marginRight: 20 },
  subRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, borderLeftWidth: 3 },
  subMeta: { flex: 1 },
  subName: { fontSize: 11, fontWeight: '500' },
  subAmount: { fontSize: 9, marginTop: 1, fontVariant: ['tabular-nums'] },
  archivedRow: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginBottom: 6,
    paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, borderWidth: 0.5,
  },
  archivedDot: { width: 8, height: 8, borderRadius: 4, marginRight: 12 },
  archivedInfo: { flex: 1 },
  archivedName: { fontSize: 11, fontWeight: '400' },
  archivedDate: { fontSize: 8, marginTop: 1 },
  archivedAmount: { fontSize: 10, fontVariant: ['tabular-nums'] },
})
