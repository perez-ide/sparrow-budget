import React, { useState, useEffect, useCallback } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, FlatList, ActivityIndicator } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Feather from '@expo/vector-icons/Feather'
import { useTheme } from '../theme/colours'
import { useBudgetState, useBudgetDispatch } from '../context/AppContext'
import { fetchHistory, formatDiffText } from '../services/history'
import { confirm } from '../utils/confirm'

function formatTimeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return new Date(date).toLocaleDateString()
}

export default function HistoryScreen({ route, navigation }) {
  const { listId } = route.params
  const theme = useTheme()
  const state = useBudgetState()
  const dispatch = useBudgetDispatch()
  const insets = useSafeAreaInsets()

  const list = state.lists.find(l => l.id === listId)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadHistory()
  }, [listId])

  async function loadHistory() {
    setLoading(true)
    const data = await fetchHistory(listId)
    setHistory(data)
    setLoading(false)
  }

  const handleRollback = useCallback((entry) => {
    const date = new Date(entry.created_at).toLocaleString()
    confirm(
      'Rollback',
      `Restore this list to how it was on ${date}? Current changes will be lost.`,
      () => {
        const snap = entry.snapshot
        dispatch({
          type: 'UPDATE_LIST',
          payload: { id: listId, ...snap.list },
        })
        dispatch({
          type: 'DELETE_UNARCHIVED_ITEMS_FOR_LIST',
          payload: { listId },
        })
        for (const item of snap.items) {
          dispatch({
            type: 'ADD_ITEM',
            payload: { listId, item },
          })
        }
        navigation.goBack()
      }
    )
  }, [listId, dispatch, navigation])

  const renderItem = ({ item }) => {
    const icon = item.action === 'add_items' ? 'plus-circle'
      : item.action === 'delete_items' ? 'minus-circle'
      : 'edit'
    const iconColor = item.action === 'add_items' ? theme.positive
      : item.action === 'delete_items' ? theme.destructive
      : theme.secondaryText
    const label = item.action === 'add_items' ? 'Items added'
      : item.action === 'delete_items' ? 'Items deleted'
      : 'List updated'
    const diffText = formatDiffText(item.diff)

    return (
      <TouchableOpacity
        style={[styles.entry, { borderBottomColor: theme.separator }]}
        onPress={() => handleRollback(item)}
        activeOpacity={0.7}
      >
        <View style={styles.entryLeft}>
          <Feather name={icon} size={16} color={iconColor} style={{ marginRight: 10 }} />
          <View style={styles.entryInfo}>
            <Text style={[styles.entryAction, { color: theme.primaryText }]}>
              {label}
            </Text>
            {diffText && (
              <Text style={[styles.entryDiff, { color: theme.secondaryText }]} numberOfLines={2}>
                {diffText}
              </Text>
            )}
            <Text style={[styles.entryMeta, { color: theme.tertiaryText }]}>
              {formatTimeAgo(item.created_at)} by {item.user_id.slice(0, 8)}
            </Text>
          </View>
        </View>
        <Feather name="rotate-ccw" size={16} color={theme.accent} />
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.sectionBackground }]}>
      <View style={[styles.nav, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="chevron-left" size={22} color={theme.accent} />
          <Text style={[styles.backText, { color: theme.accent }]}>Back</Text>
        </TouchableOpacity>
        <Text style={[styles.screenTitle, { color: theme.primaryText }]} numberOfLines={1}>
          {list?.name || 'History'}
        </Text>
        <View style={styles.navSpacer} />
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={theme.accent} /></View>
      ) : history.length === 0 ? (
        <View style={styles.center}>
          <Feather name="clock" size={40} color={theme.placeholderText} />
          <Text style={[styles.emptyText, { color: theme.secondaryText }]}>No edit history yet</Text>
          <Text style={[styles.emptySub, { color: theme.tertiaryText }]}>
            Changes will appear here after syncing
          </Text>
        </View>
      ) : (
        <FlatList
          data={history}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  nav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    minHeight: 44, paddingHorizontal: 16,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center' },
  backText: { fontSize: 13, marginLeft: 2 },
  screenTitle: { fontSize: 13, fontWeight: '600', flex: 1, textAlign: 'center', marginHorizontal: 8 },
  navSpacer: { width: 60 },
  list: { paddingTop: 8, paddingBottom: 40 },
  entry: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, paddingHorizontal: 20, borderBottomWidth: 0.5,
  },
  entryLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  entryInfo: { flex: 1 },
  entryAction: { fontSize: 11, fontWeight: '400' },
  entryMeta: { fontSize: 8, marginTop: 2 },
  entryDiff: { fontSize: 10, marginTop: 2, lineHeight: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 8 },
  emptyText: { fontSize: 13, marginTop: 8 },
  emptySub: { fontSize: 9, textAlign: 'center', paddingHorizontal: 40 },
})
