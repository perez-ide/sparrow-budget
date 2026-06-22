import React, { useMemo } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  FlatList,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Feather from '@expo/vector-icons/Feather'
import { useTheme } from '../theme/colours'
import { useBudgetState } from '../context/AppContext'
import { computeTotalSpent } from '../utils/listUtils'
import { formatNaira } from '../utils/money'
import { isFeatureEnabled } from '../utils/featureUtils'

const MONTHS_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December']

export default function ArchiveScreen({ navigation }) {
  const theme = useTheme()
  const state = useBudgetState()
  const insets = useSafeAreaInsets()
  const globalDefaults = state.settings ? state.settings.globalDefaults : {}
  const showHistory = isFeatureEnabled('budgetHistory', null, globalDefaults)

  const archivedLists = useMemo(() => {
    return state.lists.filter(l => l.isArchived && l.depth === 0)
  }, [state.lists])

  const groupedByMonth = useMemo(() => {
    const groups = {}
    for (const list of archivedLists) {
      const date = list.completedAt ? new Date(list.completedAt) : null
      if (!date) continue
      const key = `${date.getFullYear()}-${date.getMonth()}`
      if (!groups[key]) {
        groups[key] = {
          label: `${MONTHS_FULL[date.getMonth()]} ${date.getFullYear()}`,
          lists: [],
        }
      }
      groups[key].lists.push(list)
    }
    return Object.values(groups).sort((a, b) => {
      const [aY, aM] = a.lists[0].completedAt.split('-').map(Number)
      const [bY, bM] = b.lists[0].completedAt.split('-').map(Number)
      return (bY - aY) || (bM - aM)
    })
  }, [archivedLists])

  if (!showHistory) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.sectionBackground }]}>
        <View style={[styles.nav, { paddingTop: insets.top }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Feather name="chevron-left" size={22} color={theme.accent} />
            <Text style={[styles.backText, { color: theme.accent }]}>Back</Text>
          </TouchableOpacity>
          <Text style={[styles.screenTitle, { color: theme.primaryText }]}>History</Text>
          <View style={styles.navSpacer} />
        </View>
        <View style={styles.empty}>
          <Feather name="archive" size={40} color={theme.placeholderText} />
          <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
            Budget history is turned off. Enable it in Settings to start saving completed lists.
          </Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.sectionBackground }]}>
      <View style={[styles.nav, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="chevron-left" size={22} color={theme.accent} />
          <Text style={[styles.backText, { color: theme.accent }]}>Back</Text>
        </TouchableOpacity>
        <Text style={[styles.screenTitle, { color: theme.primaryText }]}>History</Text>
        <View style={styles.navSpacer} />
      </View>

      {archivedLists.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="archive" size={40} color={theme.placeholderText} />
          <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
            No completed lists yet. Complete a list to save it here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={groupedByMonth}
          keyExtractor={item => item.label}
          renderItem={({ item: group }) => (
            <View>
              <Text style={[styles.monthHeader, { color: theme.secondaryText }]}>
                {group.label}
              </Text>
              {group.lists.map(list => {
                const totalSpent = computeTotalSpent(list.id, state.lists)
                const date = list.completedAt ? new Date(list.completedAt) : null
                const dateStr = date
                  ? `${date.getDate()} ${MONTHS_FULL[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`
                  : ''
                return (
                  <TouchableOpacity
                    key={list.id}
                    style={[styles.row, { backgroundColor: theme.cardBackground, borderBottomColor: theme.separator }]}
                    onPress={() => navigation.navigate('Detail', { listId: list.id })}
                  >
                    <View style={[styles.colourDot, { backgroundColor: list.colour }]} />
                    <View style={styles.rowInfo}>
                      <Text style={[styles.rowName, { color: theme.primaryText }]}>
                        {list.name}
                      </Text>
                      <Text style={[styles.rowSpent, { color: theme.secondaryText }]}>
                        {formatNaira(totalSpent)}{list.budgetCeiling ? ` of ${formatNaira(list.budgetCeiling)}` : ''}
                      </Text>
                    </View>
                    <Text style={[styles.rowDate, { color: theme.secondaryText }]}>
                      {dateStr}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    paddingHorizontal: 16,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backText: {
    fontSize: 17,
    marginLeft: 2,
  },
  screenTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  navSpacer: {
    width: 60,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyText: {
    fontSize: 15,
    textAlign: 'center',
  },
  monthHeader: {
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: 0.08,
    textTransform: 'uppercase',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 0.5,
  },
  colourDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 14,
  },
  rowInfo: {
    flex: 1,
  },
  rowName: {
    fontSize: 17,
    fontWeight: '400',
  },
  rowSpent: {
    fontSize: 13,
    marginTop: 2,
  },
  rowDate: {
    fontSize: 13,
  },
  listContent: {
    paddingBottom: 40,
  },
})
