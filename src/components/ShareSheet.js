import React, { useState, useEffect } from 'react'
import { View, Text, TextInput, TouchableOpacity, Modal, StyleSheet, ActivityIndicator } from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { useTheme } from '../theme/colours'
import { shareList, fetchShares, removeShare } from '../services/history'
import { useAuth } from '../context/AuthContext'

export default function ShareSheet({ visible, onClose, listId }) {
  const theme = useTheme()
  const { user } = useAuth()
  const [email, setEmail] = useState('')
  const [shares, setShares] = useState([])
  const [sharing, setSharing] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (visible && listId) {
      setEmail('')
      setError(null)
      loadShares()
    }
  }, [visible, listId])

  async function loadShares() {
    const data = await fetchShares(listId)
    setShares(data)
  }

  async function handleShare() {
    if (!email.trim() || !user) return
    setSharing(true)
    setError(null)
    const result = await shareList(listId, email.trim(), user.id)
    setSharing(false)
    if (result.error) {
      setError(result.error)
    } else {
      setEmail('')
      loadShares()
    }
  }

  async function handleRemove(shareId) {
    if (!user) return
    await removeShare(shareId, user.id)
    loadShares()
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: theme.rowBackground }]}>
        <View style={styles.handleRow}>
          <View style={[styles.handle, { backgroundColor: theme.secondaryText }]} />
        </View>
        <Text style={[styles.title, { color: theme.primaryText }]}>Share List</Text>

        <View style={styles.inputRow}>
          <TextInput
            style={[styles.input, { backgroundColor: theme.sectionBackground, color: theme.primaryText, borderColor: theme.separator }]}
            placeholder="Enter email to share with"
            placeholderTextColor={theme.tertiaryText}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            returnKeyType="send"
            onSubmitEditing={handleShare}
          />
          <TouchableOpacity
            style={[styles.shareBtn, { backgroundColor: theme.accent }, (!email.trim() || sharing) && { opacity: 0.5 }]}
            onPress={handleShare}
            disabled={!email.trim() || sharing}
          >
            {sharing ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Feather name="send" size={16} color="#fff" />
            )}
          </TouchableOpacity>
        </View>

        {error && (
          <Text style={[styles.error, { color: theme.destructive }]}>{error}</Text>
        )}

        {shares.length > 0 && (
          <View style={styles.sharesList}>
            <Text style={[styles.sharesHeader, { color: theme.secondaryText }]}>SHARED WITH</Text>
            {shares.map(s => (
              <View key={s.id} style={[styles.shareRow, { borderBottomColor: theme.separator }]}>
                <Feather name="mail" size={16} color={theme.secondaryText} style={{ marginRight: 10 }} />
                <Text style={[styles.shareEmail, { color: theme.primaryText }]} numberOfLines={1}>
                  {s.shared_with_email}
                </Text>
                {s.shared_by_user_id === user?.id && (
                  <TouchableOpacity onPress={() => handleRemove(s.id)} style={styles.removeBtn}>
                    <Feather name="x" size={16} color={theme.destructive} />
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity style={[styles.closeBtn, { borderColor: theme.separator }]} onPress={onClose}>
          <Text style={[styles.closeText, { color: theme.primaryText }]}>Done</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.40)' },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingTop: 12, paddingBottom: 40, paddingHorizontal: 20,
  },
  handleRow: { alignItems: 'center', marginBottom: 12 },
  handle: { width: 36, height: 4, borderRadius: 2 },
  title: { fontSize: 16, fontWeight: '700', marginBottom: 16, textAlign: 'center' },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    flex: 1, height: 44, borderRadius: 10, paddingHorizontal: 14,
    fontSize: 11, borderWidth: 0.5,
  },
  shareBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  error: { fontSize: 9, marginTop: 8, textAlign: 'center' },
  sharesList: { marginTop: 20 },
  sharesHeader: { fontSize: 7, fontWeight: '500', letterSpacing: 0.5, marginBottom: 8 },
  shareRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, borderBottomWidth: 0.5,
  },
  shareEmail: { flex: 1, fontSize: 11 },
  removeBtn: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  closeBtn: {
    marginTop: 20, height: 44, borderRadius: 10,
    borderWidth: 0.5, justifyContent: 'center', alignItems: 'center',
  },
  closeText: { fontSize: 13, fontWeight: '500' },
})
