import { Alert, Platform } from 'react-native'

export function confirm(title, message, onConfirm, onCancel) {
  if (Platform.OS === 'web') {
    if (window.confirm(title + '\n\n' + message)) {
      if (onConfirm) onConfirm()
    } else if (onCancel) {
      onCancel()
    }
    return
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel', onPress: onCancel },
    { text: 'Confirm', style: 'destructive', onPress: onConfirm },
  ])
}

export function confirmDestructive(title, message, confirmLabel, onConfirm, onCancel) {
  if (Platform.OS === 'web') {
    if (window.confirm(title + '\n\n' + message)) {
      if (onConfirm) onConfirm()
    } else if (onCancel) {
      onCancel()
    }
    return
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel', onPress: onCancel },
    { text: confirmLabel || 'Delete', style: 'destructive', onPress: onConfirm },
  ])
}
