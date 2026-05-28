import React from 'react'
import { View, Platform } from 'react-native'

let GestureView
try {
  if (Platform.OS !== 'web') {
    const GH = require('react-native-gesture-handler')
    GestureView = GH.GestureHandlerRootView
  } else {
    GestureView = View
  }
} catch {
  GestureView = View
}

export default function GestureRoot({ children, style }) {
  return <GestureView style={style}>{children}</GestureView>
}
