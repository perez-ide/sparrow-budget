import React, { useEffect, useState } from 'react'
import { AppState, View, Text, ActivityIndicator, StyleSheet, Platform, StatusBar } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import Feather from '@expo/vector-icons/Feather'
import { BudgetProvider, useBudgetDispatch } from './src/context/AppContext'
import { AuthProvider } from './src/context/AuthContext'
import GestureRoot from './src/components/GestureRoot'
import ErrorBoundary from './src/components/ErrorBoundary'
import HomeScreen from './src/screens/HomeScreen'
import ListDetailScreen from './src/screens/ListDetailScreen'
import CalendarScreen from './src/screens/CalendarScreen'
import SettingsScreen from './src/screens/SettingsScreen'
import ArchiveScreen from './src/screens/ArchiveScreen'
import OnboardingScreen from './src/screens/OnboardingScreen'
import LoginScreen from './src/screens/LoginScreen'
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
  const [initialRoute] = useState('Splash')

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={darkTheme.sectionBackground} />
      <GestureRoot style={{ flex: 1 }}>
        <ErrorBoundary>
          <SafeAreaProvider>
            <AuthProvider>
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
                        <Stack.Screen name="Login" component={LoginScreen} />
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
            </AuthProvider>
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
