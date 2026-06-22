import React from 'react'
import { View, StyleSheet } from 'react-native'

export default function ProgressBar({ progress, fillColor, height = 6, background }) {
  const clamped = Math.max(0, Math.min(1, progress))
  const pct = Math.round(clamped * 100)
  const h = Math.round(height)
  return (
    <View style={[styles.track, { height: h, backgroundColor: background || 'rgba(0,0,0,0.08)' }]} accessibilityLabel={`${pct}% spent`} accessibilityRole="progressbar" accessibilityValue={{ now: pct, min: 0, max: 100 }}>
      <View
        style={[
          styles.fill,
          {
            width: `${pct}%`,
            height: h,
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
