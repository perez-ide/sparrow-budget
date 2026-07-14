import React, { createContext, useContext, useEffect, useState, useRef } from 'react'
import { setSyncStatusCallback } from '../services/sync'

const SyncStatusContext = createContext({ status: 'idle', lastSynced: null, error: null })

export function SyncProvider({ children }) {
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState(null)
  const lastSyncedRef = useRef(null)
  const idleTimerRef = useRef(null)

  useEffect(() => {
    setSyncStatusCallback((newStatus, errMsg) => {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current)
        idleTimerRef.current = null
      }

      if (newStatus === 'synced') {
        lastSyncedRef.current = new Date()
        setStatus('synced')
        setError(null)
        idleTimerRef.current = setTimeout(() => setStatus('idle'), 3000)
      } else if (newStatus === 'error') {
        setStatus('error')
        setError(errMsg || 'Sync failed')
        idleTimerRef.current = setTimeout(() => setStatus('idle'), 5000)
      } else {
        setStatus(newStatus)
        setError(null)
      }
    })
    return () => {
      setSyncStatusCallback(null)
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
    }
  }, [])

  const value = { status, lastSynced: lastSyncedRef.current, error }
  return (
    <SyncStatusContext.Provider value={value}>
      {children}
    </SyncStatusContext.Provider>
  )
}

export function useSyncStatus() {
  return useContext(SyncStatusContext)
}
