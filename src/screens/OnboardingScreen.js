import React, { useRef, useState, useEffect } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  useWindowDimensions, Animated, PanResponder,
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
  const [page, setPage] = useState(0)
  const translateX = useRef(new Animated.Value(0)).current
  const pulseAnim = useRef(new Animated.Value(1)).current
  const gestureStartX = useRef(0)
  const gestureStartTranslate = useRef(0)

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
    translateX.setValue(-page * width)
  }, [page, width])

  const snapToPage = (targetPage) => {
    const clamped = Math.max(0, Math.min(PAGES.length - 1, targetPage))
    setPage(clamped)
    Animated.spring(translateX, {
      toValue: -clamped * width,
      useNativeDriver: true,
      bounciness: 0,
      speed: 20,
    }).start()
  }

  const panResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: () => {
      gestureStartX.current = 0
      gestureStartTranslate.current = -page * width
    },
    onPanResponderMove: (_, g) => {
      const raw = gestureStartTranslate.current + g.dx
      const minX = -(PAGES.length - 1) * width
      const clamped = Math.max(minX, Math.min(0, raw))
      translateX.setValue(clamped)
    },
    onPanResponderRelease: (_, g) => {
      const threshold = width * 0.25
      if (g.dx < -threshold) {
        snapToPage(page + 1)
      } else if (g.dx > threshold) {
        snapToPage(page - 1)
      } else {
        snapToPage(page)
      }
    },
  })).current

  const next = () => {
    if (page === PAGES.length - 1) { done(); return }
    snapToPage(page + 1)
  }

  const done = async () => {
    await AsyncStorage.setItem('@sparrow:onboarding_done', 'true')
    navigation.replace('Splash')
  }

  const isLast = page === PAGES.length - 1
  const current = PAGES[page]

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.sectionBackground }]}>
      <View style={styles.topSection}>
        <TouchableOpacity onPress={done} style={styles.skipBtn} accessibilityLabel="Skip onboarding" accessibilityRole="button">
          <Text style={[styles.skipText, { color: theme.secondaryText }]}>Skip</Text>
        </TouchableOpacity>
        <View style={styles.logoArea}>
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <Feather name="feather" size={48} color={theme.accent} />
          </Animated.View>
          <Text style={[styles.logoName, { color: theme.primaryText }]}>Sparrow</Text>
        </View>
      </View>

      <View style={[styles.pagesContainer, { width: width * PAGES.length }]} {...panResponder.panHandlers}>
        <Animated.View style={[styles.pagesRow, { width: width * PAGES.length, transform: [{ translateX }] }]}>
          {PAGES.map((item, i) => (
            <View key={i} style={[styles.page, { width }]}>
              <View style={[styles.iconCircle, { backgroundColor: item.colour + '18' }]}>
                <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                  <Feather name={item.icon} size={56} color={item.colour} />
                </Animated.View>
              </View>
              <Text style={[styles.pageTitle, { color: theme.primaryText }]}>{item.title}</Text>
              <Text style={[styles.pageSubtitle, { color: theme.secondaryText }]}>{item.subtitle}</Text>
            </View>
          ))}
        </Animated.View>
      </View>

      <View style={styles.bottomSection}>
        <View style={styles.dots}>
          {PAGES.map((_, i) => (
            <TouchableOpacity key={i} onPress={() => snapToPage(i)} accessibilityLabel={`Go to page ${i + 1}: ${PAGES[i].title}`} accessibilityRole="button" accessibilityState={{ selected: i === page }}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: PAGES[i].colour },
                  i === page && styles.dotActive,
                ]}
              />
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity style={[styles.cta, { backgroundColor: current.colour }]} onPress={next} accessibilityLabel={isLast ? 'Get Started' : 'Next page'} accessibilityRole="button">
          <Text style={styles.ctaText}>{isLast ? 'Get Started' : 'Next'}</Text>
          <Feather name="arrow-right" size={18} color="#fff" style={{ marginLeft: 6 }} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
  topSection: { paddingHorizontal: 24, paddingTop: 16 },
  skipBtn: { alignSelf: 'flex-end', padding: 8 },
  skipText: { fontSize: 11, fontWeight: '500' },
  logoArea: { alignItems: 'center', marginTop: 8, marginBottom: 16 },
  logoName: { fontSize: 18, fontWeight: '700', marginTop: 8, letterSpacing: -0.3 },
  pagesContainer: { flex: 1, overflow: 'hidden' },
  pagesRow: { flexDirection: 'row', flex: 1 },
  page: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  iconCircle: { width: 120, height: 120, borderRadius: 60, justifyContent: 'center', alignItems: 'center', marginBottom: 28 },
  pageTitle: { fontSize: 20, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  pageSubtitle: { fontSize: 11, textAlign: 'center', lineHeight: 22, paddingHorizontal: 8 },
  bottomSection: { alignItems: 'center', paddingBottom: 40, paddingHorizontal: 24 },
  dots: { flexDirection: 'row', gap: 8, marginBottom: 28, alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, opacity: 0.25 },
  dotActive: { opacity: 1, transform: [{ scale: 1.15 }] },
  cta: {
    flexDirection: 'row', width: '100%', height: 50, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
  },
  ctaText: { color: '#fff', fontSize: 12, fontWeight: '600' },
})
