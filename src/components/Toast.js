import React, { useEffect, useRef } from 'react'
import { Animated, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { useBudgetState, useBudgetDispatch } from '../context/AppContext'

export default function Toast() {
  const state = useBudgetState()
  const dispatch = useBudgetDispatch()
  const opacity = useRef(new Animated.Value(0)).current
  const timerRef = useRef(null)

  useEffect(() => {
    if (state.undoStack) {
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start()

      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        Animated.timing(opacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          dispatch({ type: 'CLEAR_UNDO' })
        })
      }, 4000)
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [state.undoStack])

  const handleUndo = () => {
    if (!state.undoStack) return
    const action = state.undoStack
    dispatch({ type: 'CLEAR_UNDO', payload: null })

    if (action.type === 'delete-item') {
      const list = state.lists.find(l => l.id === action.listId)
      if (list) {
        const items = [...list.items, action.item]
          .sort((a, b) => a.order - b.order)
          .map((it, i) => ({ ...it, order: i }))
        dispatch({
          type: 'REORDER_ITEMS',
          payload: { listId: action.listId, items },
        })
      }
    } else if (action.type === 'delete-list') {
      dispatch({ type: 'ADD_LIST', payload: action.list })
    }

    Animated.timing(opacity, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start()
  }

  if (!state.undoStack) return null

  return (
    <Animated.View style={[styles.toast, { opacity }]}>
      <Text style={styles.toastText}>Deleted</Text>
      <TouchableOpacity onPress={handleUndo} accessibilityLabel="Undo delete" accessibilityRole="button">
        <Text style={styles.undoBtn}>Undo</Text>
      </TouchableOpacity>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: 120,
    left: 40,
    right: 40,
    backgroundColor: '#1c1c1e',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  toastText: {
    color: '#fff',
    fontSize: 11,
  },
  undoBtn: {
    color: '#007AFF',
    fontWeight: '600',
    fontSize: 11,
  },
})
