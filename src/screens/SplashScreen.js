import React, { useEffect, useRef } from 'react'
import { View, Text, StyleSheet, Animated } from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { useTheme } from '../theme/colours'

export default function SplashScreen({ navigation }) {
  const theme = useTheme()
  const scaleAnim = useRef(new Animated.Value(0.6)).current
  const fadeAnim = useRef(new Animated.Value(0)).current

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, bounciness: 12, speed: 14 }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
      Animated.delay(1600),
      Animated.timing(fadeAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start(async () => {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default
      const onboarded = await AsyncStorage.getItem('@sparrow:onboarding_done')
      navigation.replace(onboarded ? 'Home' : 'Onboarding')
    })
  }, [])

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
