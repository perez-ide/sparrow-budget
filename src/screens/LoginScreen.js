import React, { useRef } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Alert, Platform,
} from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useTheme } from '../theme/colours'

const isWeb = Platform.OS === 'web'

function useGoogleAuth() {
  try {
    if (!isWeb) {
      const { useAutoDiscovery, useAuthRequest, makeRedirectUri } = require('expo-auth-session')
      const discovery = useAutoDiscovery('https://accounts.google.com')
      return useAuthRequest(
        {
          clientId: 'YOUR_GOOGLE_CLIENT_ID',
          iosClientId: 'YOUR_IOS_CLIENT_ID',
          redirectUri: makeRedirectUri({ native: 'com.sparrow.app:/oauth2redirect/google' }),
          scopes: ['openid', 'profile', 'email'],
        },
        discovery
      )
    }
  } catch {}
  return [null, null, null]
}

export default function LoginScreen({ navigation }) {
  const theme = useTheme()
  const [request, response, promptAsync] = useGoogleAuth()
  const handledRef = useRef(false)

  if (response?.type === 'success' && !handledRef.current) {
    handledRef.current = true
    completeAuth('google', { accessToken: response.params.access_token })
  }

  const completeAuth = async (provider, data) => {
    await AsyncStorage.setItem('@sparrow:user', JSON.stringify({ provider, ...data }))
    navigation.replace('Home')
  }

  const handleSkip = async () => {
    await AsyncStorage.setItem('@sparrow:user', JSON.stringify({ skipped: true }))
    navigation.replace('Home')
  }

  const handleGoogle = async () => {
    if (isWeb) {
      if (!window.confirm('Google Sign-In is not available on web.\n\nTap OK to continue without signing in.')) return
      handleSkip()
      return
    }
    if (promptAsync) await promptAsync()
  }

  const handleApple = async () => {
    if (isWeb) { handleSkip(); return }
    try {
      const AppleAuth = require('expo-apple-authentication')
      const credential = await AppleAuth.signInAsync({
        requestedScopes: [
          AppleAuth.AppleAuthenticationScope.FULL_NAME,
          AppleAuth.AppleAuthenticationScope.EMAIL,
        ],
      })
      completeAuth('apple', { userId: credential.user, email: credential.email })
    } catch (e) {
      if (e.code === 'ERR_CANCELED') return
      handleSkip()
    }
  }

  let AppleBtn = null
  try {
    if (!isWeb) {
      const AppleAuth = require('expo-apple-authentication')
      AppleBtn = (
        <AppleAuth.AppleAuthenticationButton
          buttonType={AppleAuth.AppleAuthenticationButtonType.SIGN_IN}
          buttonStyle={AppleAuth.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={12}
          style={styles.appleBtn}
          onPress={handleApple}
        />
      )
    }
  } catch {}

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.sectionBackground }]}>
      <View style={styles.content}>
        <Feather name="feather" size={56} color={theme.accent} />
        <Text style={[styles.title, { color: theme.primaryText }]}>Sparrow</Text>
        <Text style={[styles.subtitle, { color: theme.secondaryText }]}>A Budgeting App</Text>
        <Text style={[styles.tagline, { color: theme.secondaryText }]}>Sign in to sync across devices, or skip to start budgeting right away.</Text>

        <TouchableOpacity style={[styles.btn, { backgroundColor: theme.cardBackground, borderWidth: 0.5, borderColor: theme.separator }]} onPress={handleGoogle}>
          <Feather name="mail" size={20} color={theme.primaryText} />
          <Text style={[styles.btnText, { color: theme.primaryText }]}>Continue with Google</Text>
        </TouchableOpacity>

        {AppleBtn}

        <TouchableOpacity onPress={handleSkip} style={styles.skipRow}>
          <Text style={[styles.skipLabel, { color: theme.secondaryText }]}>Skip for now</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  title: { fontSize: 32, fontWeight: '700', marginTop: 12, letterSpacing: -0.5 },
  subtitle: { fontSize: 15, marginTop: 4, fontWeight: '400' },
  tagline: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginTop: 24, marginBottom: 36, paddingHorizontal: 12 },
  btn: { flexDirection: 'row', width: '100%', height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center', gap: 10, marginBottom: 12 },
  btnText: { fontSize: 16, fontWeight: '500' },
  skipRow: { marginTop: 20, padding: 8 },
  skipLabel: { fontSize: 15, fontWeight: '500', textDecorationLine: 'underline' },
})
