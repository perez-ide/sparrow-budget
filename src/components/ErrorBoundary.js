import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { darkTheme } from '../theme/colours'

export default class ErrorBoundary extends React.Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Sparrow ErrorBoundary:', error, errorInfo)
  }

  handleReset = () => {
    this.setState({ error: null }, () => {
      if (this.props.onReset) this.props.onReset()
    })
  }

  render() {
    if (this.state.error) {
      return (
        <View style={styles.container}>
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.message}>{this.state.error.message}</Text>
          <TouchableOpacity style={styles.btn} onPress={this.handleReset}>
            <Text style={styles.btnText}>Restart App</Text>
          </TouchableOpacity>
        </View>
      )
    }
    return this.props.children
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: darkTheme.sectionBackground, padding: 32 },
  title: { fontSize: 16, fontWeight: '700', color: darkTheme.primaryText, marginBottom: 12 },
  message: { fontSize: 10, color: darkTheme.secondaryText, textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  btn: { backgroundColor: darkTheme.accent, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  btnText: { color: '#fff', fontSize: 11, fontWeight: '600' },
})
