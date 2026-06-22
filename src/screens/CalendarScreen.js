import React, { useState, useMemo, useRef } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  FlatList, PanResponder, Animated, useWindowDimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Feather from '@expo/vector-icons/Feather'
import { useTheme } from '../theme/colours'
import { useBudgetState } from '../context/AppContext'
import { computeTotalSpent } from '../utils/listUtils'
import { formatNaira } from '../utils/money'
import {
  getMonthGrid, formatMonthHeader, getDaySpendData, getListsForMonth,
} from '../utils/calendarUtils'

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SWIPE_THRESHOLD = 50

export default function CalendarScreen({ navigation }) {
  const theme = useTheme()
  const state = useBudgetState()
  const insets = useSafeAreaInsets()
  const { width: windowWidth } = useWindowDimensions()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [selectedDay, setSelectedDay] = useState(null)
  const translateX = useRef(new Animated.Value(0)).current
  const calPadding = 24
  const cellSize = Math.floor((windowWidth - calPadding) / 7)

  const grid = useMemo(() => getMonthGrid(year, month), [year, month])
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth()
  const listsForMonth = useMemo(() => getListsForMonth(year, month, state.lists), [year, month, state.lists])

  const changeMonth = (direction) => {
    Animated.timing(translateX, {
      toValue: direction > 0 ? -windowWidth : windowWidth,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      if (direction > 0) {
        if (month === 11) { setYear(y => y + 1); setMonth(0) }
        else setMonth(m => m + 1)
      } else {
        if (month === 0) { setYear(y => y - 1); setMonth(11) }
        else setMonth(m => m - 1)
      }
      setSelectedDay(null)
      translateX.setValue(0)
    })
  }

  const panResponder = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderRelease: (_, g) => {
      if (g.dx < -SWIPE_THRESHOLD) changeMonth(1)
      else if (g.dx > SWIPE_THRESHOLD) changeMonth(-1)
      else Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start()
    },
    onPanResponderTerminate: () => {
      Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start()
    },
  })).current

  const goToToday = () => {
    setYear(now.getFullYear())
    setMonth(now.getMonth())
    setSelectedDay(null)
  }

  const isToday = (date) => {
    if (!date) return false
    return date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate()
  }

  const getSpendDotsForDay = (date) => {
    if (!date) return []
    const data = getDaySpendData(date, state.lists)
    return data.slice(0, 3)
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.sectionBackground }]}>
      <View style={[styles.nav, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="chevron-left" size={22} color={theme.accent} />
          <Text style={[styles.backText, { color: theme.accent }]}>Back</Text>
        </TouchableOpacity>
        <Text style={[styles.screenTitle, { color: theme.primaryText }]}>Calendar</Text>
        <TouchableOpacity onPress={goToToday} disabled={isCurrentMonth} style={styles.todayBtn}>
          <Text style={[styles.todayText, { color: isCurrentMonth ? theme.tertiaryText : theme.accent }]}>
            Today
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.monthNav}>
        <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.arrowBtn}>
          <Feather name="chevron-left" size={20} color={theme.primaryText} />
        </TouchableOpacity>
        <Text style={[styles.monthLabel, { color: theme.primaryText }]}>
          {formatMonthHeader(year, month)}
        </Text>
        <TouchableOpacity onPress={() => changeMonth(1)} style={styles.arrowBtn}>
          <Feather name="chevron-right" size={20} color={theme.primaryText} />
        </TouchableOpacity>
      </View>

      <Animated.View
        style={[styles.calendar, { transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        <View style={styles.dayHeaders}>
          {DAY_LABELS.map(d => (
            <Text key={d} style={[styles.dayHeader, { width: cellSize, color: theme.secondaryText }]}>
              {d}
            </Text>
          ))}
        </View>

        {grid.map((week, wi) => (
          <View key={wi} style={styles.weekRow}>
            {week.map((date, di) => {
              if (!date) return <View key={`e-${di}`} style={[styles.cell, { width: cellSize }]} />

              const today = isToday(date)
              const dots = getSpendDotsForDay(date)
              const isSelected = selectedDay &&
                date.getFullYear() === selectedDay.getFullYear() &&
                date.getMonth() === selectedDay.getMonth() &&
                date.getDate() === selectedDay.getDate()

              return (
                <TouchableOpacity
                  key={date.toISOString()}
                  style={[
                    styles.cell,
                    { width: cellSize, height: cellSize },
                    today && { backgroundColor: theme.accent, borderRadius: cellSize / 2 },
                    isSelected && !today && { backgroundColor: theme.iconChipBg, borderRadius: cellSize / 2 },
                  ]}
                  onPress={() => setSelectedDay(date)}
                >
                  <Text style={[styles.dayNum, { color: today ? '#fff' : theme.primaryText }]}>
                    {date.getDate()}
                  </Text>
                  {dots.length > 0 && (
                    <View style={styles.dotRow}>
                      {dots.map((d, i) => (
                        <View key={i} style={[styles.dot, { backgroundColor: d.colour }]} />
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              )
            })}
          </View>
        ))}
      </Animated.View>

      <View style={[styles.separator, { backgroundColor: theme.separator }]} />
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionLabel, { color: theme.secondaryText }]}>LISTS THIS MONTH</Text>
      </View>

      {listsForMonth.length === 0 ? (
        <View style={styles.noLists}>
          <Feather name="calendar" size={40} color={theme.placeholderText} />
          <Text style={[styles.noListsText, { color: theme.secondaryText }]}>
            No lists have a budget period assigned. Assign a period in List Settings.
          </Text>
        </View>
      ) : (
        <FlatList
          data={listsForMonth}
          keyExtractor={item => item.id}
          renderItem={({ item }) => {
            const spent = computeTotalSpent(item.id, state.lists)
            const start = new Date(item.period.startDate + 'T00:00:00')
            const end = new Date(item.period.endDate + 'T00:00:00')
            const range = `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]} \u2013 ${end.getDate()} ${MONTHS_SHORT[end.getMonth()]}`
            return (
              <TouchableOpacity
                style={[styles.listRow, { borderBottomColor: theme.separator }]}
                onPress={() => navigation.navigate('Detail', { listId: item.id })}
              >
                <View style={[styles.listDot, { backgroundColor: item.colour }]} />
                <View style={styles.listInfo}>
                  <Text style={[styles.listRowName, { color: theme.primaryText }]}>{item.name}</Text>
                  <Text style={[styles.listRowRange, { color: theme.secondaryText }]}>{range}</Text>
                </View>
                <Text style={[styles.listRowAmount, { color: theme.primaryText }]}>{formatNaira(spent)}</Text>
              </TouchableOpacity>
            )
          }}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  )
}

const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

const styles = StyleSheet.create({
  container: { flex: 1 },
  nav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    minHeight: 44, paddingHorizontal: 16,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center' },
  backText: { fontSize: 17, marginLeft: 2 },
  screenTitle: { fontSize: 17, fontWeight: '600' },
  todayBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  todayText: { fontSize: 15, fontWeight: '500' },
  monthNav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 16, paddingVertical: 8,
  },
  arrowBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  monthLabel: { fontSize: 17, fontWeight: '600', minWidth: 160, textAlign: 'center' },
  calendar: { paddingHorizontal: 12 },
  dayHeaders: { flexDirection: 'row', marginBottom: 4 },
  dayHeader: { height: 24, textAlign: 'center', fontSize: 12, fontWeight: '500' },
  weekRow: { flexDirection: 'row' },
  cell: { justifyContent: 'center', alignItems: 'center', position: 'relative' },
  dayNum: { fontSize: 15, fontWeight: '400', fontVariant: ['tabular-nums'] },
  dotRow: { flexDirection: 'row', position: 'absolute', bottom: 3, gap: 2 },
  dot: { width: 4, height: 4, borderRadius: 2 },
  separator: { height: 0.5, marginHorizontal: 20, marginTop: 12, marginBottom: 8 },
  sectionHeader: { paddingHorizontal: 20, paddingVertical: 8 },
  sectionLabel: { fontSize: 11, fontWeight: '400', letterSpacing: 0.08 },
  noLists: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40, gap: 12 },
  noListsText: { fontSize: 15, textAlign: 'center' },
  listRow: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20,
    paddingVertical: 14, borderBottomWidth: 0.5,
  },
  listDot: { width: 10, height: 10, borderRadius: 5, marginRight: 12 },
  listInfo: { flex: 1 },
  listRowName: { fontSize: 15, fontWeight: '500' },
  listRowRange: { fontSize: 12, marginTop: 2 },
  listRowAmount: { fontSize: 15, fontWeight: '500', fontVariant: ['tabular-nums'] },
  listContent: { paddingBottom: 40 },
})
