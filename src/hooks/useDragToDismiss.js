import { useRef } from 'react'
import { Animated, PanResponder } from 'react-native'

export default function useDragToDismiss(onClose) {
  const translateY = useRef(new Animated.Value(0)).current
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const panResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 5,
    onPanResponderMove: (_, g) => { if (g.dy > 0) translateY.setValue(g.dy) },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 60) { onCloseRef.current() }
      else { Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start() }
    },
  })).current

  return { translateY, panResponder }
}
