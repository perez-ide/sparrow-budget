import React from 'react'
import { View, StyleSheet } from 'react-native'

export default function ProgressBar({ progress, fillColor, height = 6, background }) {
  const clamped = Math.max(0, Math.min(1, progress))
  return (
    <View style={[styles.track, { height, backgroundColor: background || 'rgba(0,0,0,0.08)' }]} accessibilityLabel={`${Math.round(clamped * 100)}% spent`} accessibilityRole="progressbar" accessibilityValue={{ now: clamped * 100, min: 0, max: 100 }}>
      <View
        style={[
          styles.fill,
          {
            width: `${clamped * 100}%`,
            height,
            backgroundColor: fillColor,
          },
        ]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  track: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: 999,
  },
})
