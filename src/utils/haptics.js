import { Platform } from 'react-native'
import * as Haptics from 'expo-haptics'

const isNative = Platform.OS !== 'web'

export function impactLight() {
  if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
}

export function impactMedium() {
  if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
}

export function notificationSuccess() {
  if (isNative) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
}

export function notificationWarning() {
  if (isNative) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
}

export function notificationError() {
  if (isNative) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
}
