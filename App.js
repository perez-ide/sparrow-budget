import React, { useEffect, useState } from 'react'
import { AppState, View, Text, ActivityIndicator, StyleSheet, Platform, StatusBar } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import AsyncStorage from '@react-native-async-storage/async-storage'
import Feather from '@expo/vector-icons/Feather'
import { BudgetProvider, useBudgetDispatch } from './src/context/AppContext'
import GestureRoot from './src/components/GestureRoot'
import ErrorBoundary from './src/components/ErrorBoundary'
import HomeScreen from './src/screens/HomeScreen'
import ListDetailScreen from './src/screens/ListDetailScreen'
import CalendarScreen from './src/screens/CalendarScreen'
import SettingsScreen from './src/screens/SettingsScreen'
import ArchiveScreen from './src/screens/ArchiveScreen'
import OnboardingScreen from './src/screens/OnboardingScreen'
import SplashScreen from './src/screens/SplashScreen'
import { darkTheme } from './src/theme/colours'

const Stack = createNativeStackNavigator()

function AppStateListener({ children }) {
  const dispatch = useBudgetDispatch()
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') dispatch({ type: 'CHECK_EXPIRED_PERIODS' })
    })
    return () => subscription.remove()
  }, [dispatch])
  return children
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [initialRoute, setInitialRoute] = useState('Splash')
  const [showSplash, setShowSplash] = useState(true)

  useEffect(() => {
    ;(async () => {
      const onboarded = await AsyncStorage.getItem('@sparrow:onboarding_done')
      if (onboarded) {
        setInitialRoute('Home')
      } else {
        setInitialRoute('Onboarding')
      }
      setReady(true)
    })()
  }, [])

  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: darkTheme.sectionBackground }}>
        <StatusBar barStyle="light-content" backgroundColor={darkTheme.sectionBackground} />
        <Feather name="feather" size={40} color={darkTheme.accent} />
        <Text style={{ fontSize: 20, fontWeight: '700', color: darkTheme.primaryText, marginTop: 12, letterSpacing: -0.3 }}>Sparrow</Text>
        <ActivityIndicator style={{ marginTop: 24 }} color={darkTheme.accent} />
      </View>
    )
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={darkTheme.sectionBackground} />
      <GestureRoot style={{ flex: 1 }}>
        <ErrorBoundary>
          <SafeAreaProvider>
          <BudgetProvider>
            <AppStateListener>
              <View style={styles.centered}>
                <NavigationContainer>
                  <Stack.Navigator
                    screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
                    initialRouteName={initialRoute}
                  >
                    <Stack.Screen name="Splash" component={SplashScreen} />
                    <Stack.Screen name="Onboarding" component={OnboardingScreen} />
                    <Stack.Screen name="Home" component={HomeScreen} />
                    <Stack.Screen name="Detail" component={ListDetailScreen} />
                    <Stack.Screen name="Calendar" component={CalendarScreen} />
                    <Stack.Screen name="Settings" component={SettingsScreen} />
                    <Stack.Screen name="Archive" component={ArchiveScreen} />
                  </Stack.Navigator>
                </NavigationContainer>
              </View>
            </AppStateListener>
          </BudgetProvider>
          </SafeAreaProvider>
        </ErrorBoundary>
      </GestureRoot>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: darkTheme.sectionBackground,
  },
  centered: {
    flex: 1,
    maxWidth: Platform.OS === 'web' ? 480 : undefined,
    width: '100%',
    alignSelf: 'center',
  },
})
