import React, { useRef, useEffect } from 'react'
import { View, Text, TouchableOpacity, Modal, StyleSheet, ScrollView, Animated, PanResponder } from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { useTheme } from '../theme/colours'

export default function ActionSheet({ visible, onClose, options, title }) {
  const theme = useTheme()
  const translateY = useRef(new Animated.Value(0)).current
  const panResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 5,
    onPanResponderMove: (_, g) => { if (g.dy > 0) translateY.setValue(g.dy) },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 60) { onCloseRef.current() }
      else { Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start() }
    },
  })).current

  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => { if (visible) translateY.setValue(0) }, [visible])

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: theme.rowBackground }]}>
        <Animated.View style={{ transform: [{ translateY }] }}>
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View style={[styles.handle, { backgroundColor: theme.secondaryText }]} />
          </View>
          {title && <Text style={[styles.title, { color: theme.secondaryText, borderBottomColor: theme.separator }]}>{title}</Text>}
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
            {options.map((opt, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.option, { borderBottomColor: theme.separator }, i === options.length - 1 && { borderBottomWidth: 0 }]}
                onPress={() => { onClose(); setTimeout(() => opt.onPress(), 200) }}
              >
                {opt.icon && <Feather name={opt.icon} size={20} color={opt.destructive ? theme.destructive : theme.primaryText} style={{ marginRight: 12 }} />}
                <Text style={[styles.optionText, { color: opt.destructive ? theme.destructive : theme.primaryText }]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.40)' },
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 12, paddingBottom: 40, paddingHorizontal: 20, maxHeight: '50%' },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 12 },
  dragArea: { paddingVertical: 8, alignSelf: 'stretch' },
  title: { fontSize: 13, textAlign: 'center', paddingVertical: 10, borderBottomWidth: 0.5, marginBottom: 4 },
  option: { flexDirection: 'row', alignItems: 'center', height: 52, borderBottomWidth: 0.5 },
  optionText: { fontSize: 17, fontWeight: '400' },
})
