import React, { useEffect, useRef } from 'react'
import { View, Text, StyleSheet, Animated } from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useTheme } from '../theme/colours'
import { useAuth } from '../context/AuthContext'

export default function SplashScreen({ navigation }) {
  const theme = useTheme()
  const scaleAnim = useRef(new Animated.Value(0.6)).current
  const fadeAnim = useRef(new Animated.Value(0)).current
  const { user, loading } = useAuth()
  const navigated = useRef(false)

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, bounciness: 12, speed: 14 }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
      Animated.delay(1600),
      Animated.timing(fadeAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start(async () => {
      if (loading || navigated.current) return
      navigated.current = true
      const [onboarded, skipLogin] = await Promise.all([
        AsyncStorage.getItem('@sparrow:onboarding_done'),
        AsyncStorage.getItem('@sparrow:skip_login'),
      ])
      if (!onboarded) {
        navigation.replace('Onboarding')
      } else if (user || skipLogin) {
        navigation.replace('Home')
      } else {
        navigation.replace('Login')
      }
    })
  }, [loading, user])

  return (
    <View style={[styles.container, { backgroundColor: theme.sectionBackground }]}>
      <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <Feather name="feather" size={64} color={theme.accent} />
        <Text style={[styles.name, { color: theme.primaryText }]}>Sparrow</Text>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { alignItems: 'center', gap: 16 },
  name: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
})
