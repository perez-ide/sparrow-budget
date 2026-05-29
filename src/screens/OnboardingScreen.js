import React, { useRef, useState, useEffect } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  useWindowDimensions, Animated, FlatList,
} from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useTheme } from '../theme/colours'

const PAGES = [
  {
    icon: 'trending-up',
    title: 'Track Every Naira',
    subtitle: 'Create budget lists for anything \u2014 groceries, utilities, travel. Set ceilings and watch your spending in real time.',
    colour: '#3B6AE8',
  },
  {
    icon: 'layers',
    title: 'Sub-lists & Quantities',
    subtitle: 'Nest lists inside lists for deep organization. Add quantities so 2 bags of rice at \u20A645,000 each totals up automatically.',
    colour: '#1DB8A0',
  },
  {
    icon: 'calendar',
    title: 'Calendar & History',
    subtitle: 'Assign a budget period to any list. Auto-archive when it ends. Browse past budgets anytime with full read-only snapshots.',
    colour: '#6B5EF8',
  },
  {
    icon: 'pie-chart',
    title: 'Dashboard & Insights',
    subtitle: 'See your total budgeted vs spent at a glance. Track progress bars, search across all lists, and split bills with friends.',
    colour: '#F5A623',
  },
]

export default function OnboardingScreen({ navigation }) {
  const theme = useTheme()
  const [page, setPage] = useState(0)
  const { width } = useWindowDimensions()
  const flatListRef = useRef(null)

  const pulseAnim = useRef(new Animated.Value(1)).current

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.92, duration: 1200, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
      ])
    )
    loop.start()
    return () => loop.stop()
  }, [pulseAnim])

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      setPage(viewableItems[0].index)
    }
  }).current

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current

  const next = () => {
    if (page === PAGES.length - 1) { done(); return }
    const nextPage = page + 1
    setPage(nextPage)
    flatListRef.current?.scrollToOffset({ offset: nextPage * width, animated: true })
  }

  const done = async () => {
    await AsyncStorage.setItem('@sparrow:onboarding_done', 'true')
    navigation.replace('Home')
  }

  const renderItem = ({ item }) => (
    <View style={[styles.page, { width }]}>
      <Animated.View style={[styles.iconCircle, { backgroundColor: item.colour + '18' }]}>
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <Feather name={item.icon} size={56} color={item.colour} />
        </Animated.View>
      </Animated.View>
      <Text style={[styles.pageTitle, { color: theme.primaryText }]}>{item.title}</Text>
      <Text style={[styles.pageSubtitle, { color: theme.secondaryText }]}>{item.subtitle}</Text>
    </View>
  )

  const isLast = page === PAGES.length - 1
  const current = PAGES[page]

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.sectionBackground }]}>
      <View style={styles.topSection}>
        <TouchableOpacity onPress={done} style={styles.skipBtn}>
          <Text style={[styles.skipText, { color: theme.secondaryText }]}>Skip</Text>
        </TouchableOpacity>
        <View style={styles.logoArea}>
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <Feather name="feather" size={48} color={theme.accent} />
          </Animated.View>
          <Text style={[styles.logoName, { color: theme.primaryText }]}>Sparrow</Text>
        </View>
      </View>

      <FlatList
        ref={flatListRef}
        data={PAGES}
        renderItem={renderItem}
        keyExtractor={(_, i) => String(i)}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
      />

      <View style={styles.bottomSection}>
        <View style={styles.dots}>
          {PAGES.map((_, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => { setPage(i); flatListRef.current?.scrollToOffset({ offset: i * width, animated: true }) }}
            >
              <View
                style={[
                  styles.dot,
                  i === page && styles.dotActive,
                  { backgroundColor: PAGES[i].colour },
                ]}
              />
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity style={[styles.cta, { backgroundColor: current.colour }]} onPress={next}>
          <Text style={styles.ctaText}>{isLast ? 'Get Started' : 'Next'}</Text>
          <Feather name="arrow-right" size={18} color="#fff" style={{ marginLeft: 6 }} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topSection: { paddingHorizontal: 24, paddingTop: 16 },
  skipBtn: { alignSelf: 'flex-end', padding: 8 },
  skipText: { fontSize: 15, fontWeight: '500' },
  logoArea: { alignItems: 'center', marginTop: 8, marginBottom: 16 },
  logoName: { fontSize: 22, fontWeight: '700', marginTop: 8, letterSpacing: -0.3 },
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  iconCircle: { width: 120, height: 120, borderRadius: 60, justifyContent: 'center', alignItems: 'center', marginBottom: 28 },
  pageTitle: { fontSize: 24, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  pageSubtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22, paddingHorizontal: 8 },
  bottomSection: { alignItems: 'center', paddingBottom: 40, paddingHorizontal: 24 },
  dots: { flexDirection: 'row', gap: 8, marginBottom: 28 },
  dot: { width: 8, height: 8, borderRadius: 4, opacity: 0.25 },
  dotActive: { opacity: 1, transform: [{ scale: 1.15 }] },
  cta: {
    flexDirection: 'row', width: '100%', height: 50, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
  },
  ctaText: { color: '#fff', fontSize: 16, fontWeight: '600' },
})
