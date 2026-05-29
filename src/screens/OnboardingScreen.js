import React, { useRef, useState, useEffect } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  useWindowDimensions, Animated,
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
  const { width } = useWindowDimensions()
  const scrollX = useRef(new Animated.Value(0)).current
  const scrollRef = useRef(null)
  const pulseAnim = useRef(new Animated.Value(1)).current
  const [page, setPage] = useState(0)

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

  useEffect(() => {
    const listener = scrollX.addListener(({ value }) => {
      const idx = Math.round(value / width)
      if (idx >= 0 && idx < PAGES.length) setPage(idx)
    })
    return () => scrollX.removeListener(listener)
  }, [scrollX, width])

  const scrollTo = (index) => {
    scrollRef.current?.scrollTo({ x: index * width, animated: true })
    setPage(index)
  }

  const next = () => {
    if (page === PAGES.length - 1) { done(); return }
    scrollTo(page + 1)
  }

  const done = async () => {
    await AsyncStorage.setItem('@sparrow:onboarding_done', 'true')
    navigation.replace('Home')
  }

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

      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
      >
        {PAGES.map((item, i) => (
          <View key={i} style={[styles.page, { width }]}>
            <Animated.View style={[styles.iconCircle, { backgroundColor: item.colour + '18' }]}>
              <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                <Feather name={item.icon} size={56} color={item.colour} />
              </Animated.View>
            </Animated.View>
            <Text style={[styles.pageTitle, { color: theme.primaryText }]}>{item.title}</Text>
            <Text style={[styles.pageSubtitle, { color: theme.secondaryText }]}>{item.subtitle}</Text>
          </View>
        ))}
      </Animated.ScrollView>

      <View style={styles.bottomSection}>
        <View style={styles.dots}>
          {PAGES.map((_, i) => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width]
            const dotWidth = scrollX.interpolate({
              inputRange,
              outputRange: [8, 24, 8],
              extrapolate: 'clamp',
            })
            const dotOpacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.25, 1, 0.25],
              extrapolate: 'clamp',
            })
            return (
              <TouchableOpacity key={i} onPress={() => scrollTo(i)}>
                <Animated.View
                  style={[
                    styles.dot,
                    { backgroundColor: PAGES[i].colour, width: dotWidth, opacity: dotOpacity },
                  ]}
                />
              </TouchableOpacity>
            )
          })}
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
  dots: { flexDirection: 'row', gap: 8, marginBottom: 28, alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  cta: {
    flexDirection: 'row', width: '100%', height: 50, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
  },
  ctaText: { color: '#fff', fontSize: 16, fontWeight: '600' },
})
