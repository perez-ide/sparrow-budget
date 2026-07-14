import React, { useState } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  ScrollView, Switch,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Feather from '@expo/vector-icons/Feather'
import * as Haptics from '../utils/haptics'
import { confirm } from '../utils/confirm'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useTheme } from '../theme/colours'
import ExportSheet from '../components/ExportSheet'
import { useBudgetState, useBudgetDispatch } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useSyncStatus } from '../context/SyncContext'
import { signOut } from '../services/auth'
import { pushToServer } from '../services/sync'
import {
  FEATURE_LABELS,
  FEATURE_DESCRIPTIONS,
  DEFAULT_GLOBAL_DEFAULTS,
} from '../utils/featureUtils'

const OPTIONAL_FEATURES = ['quantityField', 'subLists', 'splitCalculator', 'budgetHistory', 'budgetRollover']

export default function SettingsScreen({ navigation }) {
  const theme = useTheme()
  const state = useBudgetState()
  const dispatch = useBudgetDispatch()
  const insets = useSafeAreaInsets()
  const { user } = useAuth()
  const { lastSynced, status } = useSyncStatus()
  const globalDefaults = state.settings ? state.settings.globalDefaults : DEFAULT_GLOBAL_DEFAULTS
  const [exportVisible, setExportVisible] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [syncingNow, setSyncingNow] = useState(false)
  const [syncError, setSyncError] = useState(null)

  const toggleFeature = (feature) => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: { [feature]: !globalDefaults[feature] },
    })
  }

  const handleSignOut = () => {
    confirm('Sign Out', 'You will be signed out of cloud sync. Your data remains on this device.', async () => {
      setSigningOut(true)
      try {
        await signOut()
        await AsyncStorage.removeItem('@sparrow:skip_login')
      } catch (e) {
        console.warn('Sign out failed', e.message)
      } finally {
        setSigningOut(false)
      }
    })
  }

  const handleClearData = () => {
    confirm('Clear All Data', 'This will permanently delete all lists and settings. This cannot be undone.', () => {
      Haptics.notificationWarning()
      dispatch({ type: 'HYDRATE', payload: { schemaVersion: 3, settings: { globalDefaults: { ...DEFAULT_GLOBAL_DEFAULTS } }, lists: [] } })
      navigation.goBack()
    })
  }

  const handleReplayOnboarding = () => {
    confirm('Replay Onboarding', 'This will restart the onboarding flow. Your lists and data will not be affected.', async () => {
      await AsyncStorage.removeItem('@sparrow:onboarding_done')
      await AsyncStorage.removeItem('@sparrow:user')
      navigation.reset({ index: 0, routes: [{ name: 'Onboarding' }] })
    })
  }

  const renderSectionHeader = (label) => (
    <Text style={[styles.sectionHeader, { color: theme.secondaryText }]}>
      {label}
    </Text>
  )

  const renderToggleRow = (feature) => (
    <View key={feature} style={[styles.row, { backgroundColor: theme.rowBackground, borderBottomColor: theme.separator }]}>
      <View style={styles.rowInfo}>
        <Text style={[styles.rowLabel, { color: theme.primaryText }]}>
          {FEATURE_LABELS[feature]}
        </Text>
        <Text style={[styles.rowSub, { color: theme.secondaryText }]}>
          {FEATURE_DESCRIPTIONS[feature]}
        </Text>
      </View>
      <Switch
        value={globalDefaults[feature]}
        onValueChange={() => toggleFeature(feature)}
        trackColor={{ false: theme.separator, true: theme.accent + '60' }}
        thumbColor={globalDefaults[feature] ? theme.accent : theme.tertiaryText}
      />
    </View>
  )

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.sectionBackground }]}>
      <View style={[styles.nav, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="chevron-left" size={22} color={theme.accent} />
          <Text style={[styles.backText, { color: theme.accent }]}>Back</Text>
        </TouchableOpacity>
        <Text style={[styles.screenTitle, { color: theme.primaryText }]}>Settings</Text>
        <View style={styles.navSpacer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {renderSectionHeader('DEFAULT LIST FEATURES')}

        <View style={[styles.group, { backgroundColor: theme.rowBackground }]}>
          {OPTIONAL_FEATURES.map(renderToggleRow)}
        </View>

        <View style={styles.spacer} />

        {renderSectionHeader('DATA')}

        <View style={[styles.group, { backgroundColor: theme.rowBackground }]}>
          <TouchableOpacity style={[styles.row, { borderBottomColor: theme.separator }]} onPress={() => navigation.navigate('Archive')}>
            <Text style={[styles.rowLabel, { color: theme.primaryText }]}>View History</Text>
            <Feather name="chevron-right" size={18} color={theme.secondaryText} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.row, { borderBottomColor: theme.separator }]} onPress={() => setExportVisible(true)}>
            <Text style={[styles.rowLabel, { color: theme.primaryText }]}>Export CSV</Text>
            <Feather name="chevron-right" size={18} color={theme.secondaryText} />
          </TouchableOpacity>
        </View>

        <View style={{ height: 24 }} />

        {renderSectionHeader('CLOUD SYNC')}

        <View style={[styles.group, { backgroundColor: theme.rowBackground }]}>
          {user ? (
            <>
              <View style={[styles.row, { borderBottomColor: theme.separator }]}>
                <View style={styles.rowInfo}>
                  <Text style={[styles.rowLabel, { color: theme.primaryText }]}>
                    Signed in as
                  </Text>
                  <Text style={[styles.rowSub, { color: theme.secondaryText }]}>
                    {user.email}
                  </Text>
                  {lastSynced && (
                    <Text style={[styles.rowSub, { color: theme.tertiaryText, marginTop: 4, fontSize: 8 }]}>
                      Last synced: {formatTimeAgo(lastSynced)}
                    </Text>
                  )}
                </View>
                <Feather name="check-circle" size={18} color={theme.accent} />
              </View>
              <TouchableOpacity
                style={[styles.row, { borderBottomColor: theme.separator }]}
                onPress={async () => {
                  if (syncingNow || !state) return
                  setSyncError(null)
                  setSyncingNow(true)
                  try {
                    await pushToServer(state, user.id)
                  } catch (e) {
                    setSyncError(e.message || 'Sync failed')
                  } finally {
                    setSyncingNow(false)
                  }
                }}
                disabled={syncingNow || status === 'syncing'}
              >
                <View style={styles.rowInfo}>
                  <Text style={[styles.rowLabel, { color: theme.primaryText }]}>
                    Sync Now
                  </Text>
                  {syncError && (
                    <Text style={[styles.rowSub, { color: theme.destructive }]}>
                      {syncError}
                    </Text>
                  )}
                  {(syncingNow || status === 'syncing') && (
                    <Text style={[styles.rowSub, { color: theme.secondaryText }]}>
                      Syncing...
                    </Text>
                  )}
                </View>
                <Feather
                  name={syncingNow || status === 'syncing' ? 'loader' : 'refresh-cw'}
                  size={16}
                  color={theme.accent}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.row, { borderBottomColor: theme.separator }]}
                onPress={handleSignOut}
                disabled={signingOut}
              >
                <Text style={[styles.destructiveLabel, { color: theme.destructive }]}>
                  {signingOut ? 'Signing out...' : 'Sign Out'}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[styles.row, { borderBottomColor: theme.separator }]}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={[styles.rowLabel, { color: theme.primaryText }]}>
                Sign In / Create Account
              </Text>
              <Feather name="chevron-right" size={18} color={theme.secondaryText} />
            </TouchableOpacity>
          )}
        </View>

        <View style={{ height: 24 }} />

        <View style={[styles.group, { backgroundColor: theme.rowBackground }]}>
          <TouchableOpacity style={[styles.row, { borderBottomColor: theme.separator }]} onPress={handleReplayOnboarding}>
            <Text style={[styles.rowLabel, { color: theme.primaryText }]}>Replay Onboarding</Text>
            <Feather name="chevron-right" size={18} color={theme.secondaryText} />
          </TouchableOpacity>
        </View>

        <View style={{ height: 24 }} />

        <View style={[styles.group, { backgroundColor: theme.rowBackground }]}>
          <TouchableOpacity
            style={[styles.row, { borderBottomColor: theme.separator }]}
            onPress={handleClearData}
          >
            <Text style={[styles.destructiveLabel, { color: theme.destructive }]}>
              Clear all data
            </Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>
      <ExportSheet visible={exportVisible} onClose={() => setExportVisible(false)} />
    </SafeAreaView>
  )
}

function formatTimeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    paddingHorizontal: 16,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backText: {
    fontSize: 13,
    marginLeft: 2,
  },
  screenTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  navSpacer: {
    width: 60,
  },
  sectionHeader: {
    fontSize: 9,
    fontWeight: '400',
    letterSpacing: 0.08,
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 8,
  },
  group: {
    borderRadius: 10,
    marginHorizontal: 16,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
  },
  rowInfo: {
    flex: 1,
    marginRight: 12,
  },
  rowLabel: {
    fontSize: 13,
    fontWeight: '400',
  },
  rowSub: {
    fontSize: 9,
    marginTop: 1,
  },
  destructiveLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  spacer: {
    height: 24,
  },
})
