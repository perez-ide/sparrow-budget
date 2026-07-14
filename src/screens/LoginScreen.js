import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, Alert, KeyboardAvoidingView, Platform,
} from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useTheme } from '../theme/colours'
import { signUpWithEmail, signInWithEmail, signInWithGoogle } from '../services/auth'
import { useAuth } from '../context/AuthContext'

export default function LoginScreen({ navigation }) {
  const theme = useTheme()
  const { user } = useAuth()
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')

  const handleAuth = async () => {
    setError('')
    if (!email.trim() || !password.trim()) {
      setError('Email and password are required.')
      return
    }
    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setLoading(true)
    try {
      if (mode === 'signin') {
        await signInWithEmail(email.trim(), password)
        await AsyncStorage.removeItem('@sparrow:skip_login')
      } else {
        await signUpWithEmail(email.trim(), password)
      }
      if (mode === 'signup') {
        Alert.alert('Check your email', 'We sent a confirmation link. You can sign in after verifying.')
        setMode('signin')
        return
      }
      navigation.replace('Home')
    } catch (e) {
      setError(e.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const handleSkip = async () => {
    await AsyncStorage.setItem('@sparrow:skip_login', 'true')
    navigation.replace('Home')
  }

  const handleGoogleSignIn = async () => {
    setError('')
    setGoogleLoading(true)
    try {
      await signInWithGoogle()
    } catch (e) {
      if (e?.code === 'SIGN_IN_CANCELLED' || e?.code === 'CANCELED') return
      setError(e.message || 'Google sign-in failed.')
    } finally {
      setGoogleLoading(false)
    }
  }

  const isSignup = mode === 'signup'

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.sectionBackground }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.content}>
          <Feather name="feather" size={48} color={theme.accent} />
          <Text style={[styles.title, { color: theme.primaryText }]}>Sparrow</Text>
          <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
            {isSignup ? 'Create an account to sync across devices' : 'Sign in to sync your data'}
          </Text>

          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: theme.separator }]} />
            <Text style={[styles.dividerText, { color: theme.secondaryText }]}>or</Text>
            <View style={[styles.dividerLine, { backgroundColor: theme.separator }]} />
          </View>

          <TouchableOpacity
            style={[styles.googleBtn, { backgroundColor: theme.cardBackground, borderColor: theme.separator }]}
            onPress={handleGoogleSignIn}
            disabled={googleLoading}
            accessibilityLabel="Sign in with Google"
            accessibilityRole="button"
          >
            <Feather name="chrome" size={20} color={theme.primaryText} />
            <Text style={[styles.googleBtnText, { color: theme.primaryText }]}>
              {googleLoading ? 'Please wait...' : 'Continue with Google'}
            </Text>
          </TouchableOpacity>

          <View style={styles.formSpacer} />

          <View style={styles.form}>
            <TextInput
              style={[styles.input, { backgroundColor: theme.cardBackground, borderColor: theme.separator, color: theme.primaryText }]}
              placeholder="Email"
              placeholderTextColor={theme.placeholderText}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel="Email address"
            />
            <TextInput
              style={[styles.input, { backgroundColor: theme.cardBackground, borderColor: theme.separator, color: theme.primaryText }]}
              placeholder="Password"
              placeholderTextColor={theme.placeholderText}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              accessibilityLabel="Password"
            />
            {isSignup && (
              <TextInput
                style={[styles.input, { backgroundColor: theme.cardBackground, borderColor: theme.separator, color: theme.primaryText }]}
                placeholder="Confirm password"
                placeholderTextColor={theme.placeholderText}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                accessibilityLabel="Confirm password"
              />
            )}

            {error ? (
              <Text style={[styles.error, { color: theme.negative }]}>{error}</Text>
            ) : null}

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
              onPress={handleAuth}
              disabled={loading}
              accessibilityLabel={isSignup ? 'Create account' : 'Sign in'}
              accessibilityRole="button"
            >
              <Text style={styles.primaryBtnText}>
                {loading ? 'Please wait...' : isSignup ? 'Create Account' : 'Sign In'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => { setMode(isSignup ? 'signin' : 'signup'); setError('') }}
            style={styles.switchRow}
            accessibilityLabel={isSignup ? 'Already have an account? Sign in' : "Don't have an account? Create one"}
            accessibilityRole="button"
          >
            <Text style={[styles.switchText, { color: theme.secondaryText }]}>
              {isSignup ? 'Already have an account? Sign in' : "Don't have an account? Create one"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleSkip} style={styles.skipRow}>
            <Text style={[styles.skipLabel, { color: theme.secondaryText }]}>Skip for now</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  title: { fontSize: 28, fontWeight: '700', marginTop: 12, letterSpacing: -0.5 },
  subtitle: { fontSize: 10, marginTop: 6, textAlign: 'center', lineHeight: 20, marginBottom: 32 },
  form: { width: '100%', gap: 12 },
  input: {
    height: 50, borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, fontSize: 12,
  },
  error: { fontSize: 9, textAlign: 'center', marginTop: 4 },
  primaryBtn: {
    height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 8,
  },
  primaryBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  dividerRow: {
    flexDirection: 'row', alignItems: 'center', width: '100%', marginTop: 16, marginBottom: 12,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { marginHorizontal: 12, fontSize: 9 },
  googleBtn: {
    height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, width: '100%', flexDirection: 'row', gap: 10,
  },
  googleBtnText: { fontSize: 12, fontWeight: '500' },
  formSpacer: { height: 24 },
  switchRow: { marginTop: 20, padding: 8 },
  switchText: { fontSize: 10, fontWeight: '500', textDecorationLine: 'underline' },
  skipRow: { marginTop: 12, padding: 8 },
  skipLabel: { fontSize: 11, fontWeight: '500', textDecorationLine: 'underline' },
})
