import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'

export default class ErrorBoundary extends React.Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <View style={styles.container}>
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.message}>{this.state.error.message}</Text>
          <TouchableOpacity style={styles.btn} onPress={() => this.setState({ error: null })}>
            <Text style={styles.btnText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      )
    }
    return this.props.children
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F5F7', padding: 32 },
  title: { fontSize: 20, fontWeight: '700', color: '#111', marginBottom: 12 },
  message: { fontSize: 14, color: '#8A8A9A', textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  btn: { backgroundColor: '#3B6AE8', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  btnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
})
