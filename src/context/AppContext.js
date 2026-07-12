import React, { createContext, useContext, useReducer, useEffect, useRef, useCallback, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { DEFAULT_GLOBAL_DEFAULTS } from '../utils/featureUtils'
import { uid } from '../utils/uuid'
import { clearSpendCache } from '../utils/listUtils'
import { pullFromServer, scheduleSync } from '../services/sync'

const STORAGE_KEY = '@budgetlist:data'

const BudgetStateContext = createContext(null)
const BudgetDispatchContext = createContext(null)
const BudgetHydratedContext = createContext(false)

export { BudgetHydratedContext }

function getInitialState() {
  return {
    schemaVersion: 3,
    settings: {
      globalDefaults: { ...DEFAULT_GLOBAL_DEFAULTS },
    },
    lists: [],
    undoStack: null,
  }
}

function reducer(state, action) {
  clearSpendCache()
  switch (action.type) {
    case 'HYDRATE':
      return { ...state, ...action.payload }

    case 'UPDATE_SETTINGS': {
      const globalDefaults = {
        ...state.settings.globalDefaults,
        ...action.payload,
      }
      const newState = { ...state, settings: { ...state.settings, globalDefaults } }
      persist(newState)
      return newState
    }

    case 'ADD_LIST': {
      const newList = {
        id: action.payload.id,
        name: action.payload.name,
        colour: action.payload.colour || '#3B6AE8',
        budgetCeiling: action.payload.budgetCeiling != null ? action.payload.budgetCeiling : null,
        depth: action.payload.depth || 0,
        parentId: action.payload.parentId || null,
        createdAt: new Date().toISOString(),
        completedAt: null,
        isArchived: false,
        rolloverAmount: 0,
        period: action.payload.period || null,
        periodStatus: 'active',
        featureOverrides: {
          quantityField: null,
          subLists: null,
          splitCalculator: null,
          budgetHistory: null,
          budgetRollover: null,
        },
        items: [],
        subListIds: [],
      }
      const lists = [...state.lists, newList]
      if (action.payload.parentId) {
        const parentIdx = lists.findIndex(l => l.id === action.payload.parentId)
        if (parentIdx >= 0) {
          lists[parentIdx] = {
            ...lists[parentIdx],
            subListIds: [...lists[parentIdx].subListIds, newList.id],
          }
        }
      }
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'UPDATE_LIST': {
      const lists = state.lists.map(l =>
        l.id === action.payload.id
          ? { ...l, ...action.payload }
          : l
      )
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'SET_LIST_BUDGET': {
      const lists = state.lists.map(l =>
        l.id === action.payload.id
          ? { ...l, budgetCeiling: action.payload.budgetCeiling }
          : l
      )
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'DELETE_LIST': {
      const idsToRemove = new Set([action.payload.id])
      const collectChildren = (parentId) => {
        const list = state.lists.find(l => l.id === parentId)
        if (list) {
          for (const subId of list.subListIds) {
            idsToRemove.add(subId)
            collectChildren(subId)
          }
        }
      }
      collectChildren(action.payload.id)

      const lists = state.lists
        .filter(l => !idsToRemove.has(l.id))
        .map(l => ({
          ...l,
          subListIds: l.subListIds.filter(sid => !idsToRemove.has(sid)),
        }))
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'ARCHIVE_LIST': {
      const lists = state.lists.map(l =>
        l.id === action.payload.id
          ? {
              ...l,
              isArchived: true,
              completedAt: new Date().toISOString(),
              periodStatus: l.period ? 'archived' : l.periodStatus,
            }
          : l
      )
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'UNARCHIVE_LIST': {
      const lists = state.lists.map(l =>
        l.id === action.payload.id
          ? { ...l, isArchived: false, completedAt: null }
          : l
      )
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'COMPLETE_LIST_WITH_ROLLOVER': {
      let lists = state.lists.map(l =>
        l.id === action.payload.id
          ? {
              ...l,
              isArchived: true,
              completedAt: new Date().toISOString(),
              periodStatus: l.period ? 'archived' : l.periodStatus,
            }
          : l
      )
      if (action.payload.rolloverListId) {
        const rolloverList = {
          id: action.payload.rolloverListId,
          name: action.payload.rolloverName || 'New List',
          colour: action.payload.colour || '#3B6AE8',
          budgetCeiling: action.payload.rolloverAmount,
          depth: 0,
          parentId: null,
          createdAt: new Date().toISOString(),
          completedAt: null,
          isArchived: false,
          rolloverAmount: 0,
          period: action.payload.period || null,
          periodStatus: 'active',
          featureOverrides: {
            quantityField: null,
            subLists: null,
            splitCalculator: null,
            budgetHistory: null,
            budgetRollover: null,
          },
          items: [],
          subListIds: [],
        }
        lists = [...lists, rolloverList]
      }
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'SET_PERIOD': {
      const lists = state.lists.map(l =>
        l.id === action.payload.id
          ? { ...l, period: action.payload.period, periodStatus: 'active' }
          : l
      )
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'SET_PERIOD_STATUS': {
      const lists = state.lists.map(l =>
        l.id === action.payload.id
          ? { ...l, periodStatus: action.payload.status }
          : l
      )
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'UPDATE_FEATURE_OVERRIDE': {
      const lists = state.lists.map(l => {
        if (l.id !== action.payload.listId) return l
        return {
          ...l,
          featureOverrides: {
            ...l.featureOverrides,
            [action.payload.feature]: action.payload.value,
          },
        }
      })
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'RESET_FEATURE_OVERRIDES': {
      const lists = state.lists.map(l => {
        if (l.id !== action.payload.listId) return l
        return {
          ...l,
          featureOverrides: {
            quantityField: null,
            subLists: null,
            splitCalculator: null,
            budgetHistory: null,
            budgetRollover: null,
          },
        }
      })
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'ADD_ITEM': {
      const lists = state.lists.map(l => {
        if (l.id !== action.payload.listId) return l
        return { ...l, items: [...l.items, action.payload.item] }
      })
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'UPDATE_ITEM': {
      const lists = state.lists.map(l => {
        if (l.id !== action.payload.listId) return l
        const items = l.items.map(i =>
          i.id === action.payload.item.id ? { ...i, ...action.payload.item } : i
        )
        return { ...l, items }
      })
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'DELETE_ITEM': {
      const lists = state.lists.map(l => {
        if (l.id !== action.payload.listId) return l
        return { ...l, items: l.items.filter(i => i.id !== action.payload.itemId) }
      })
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'TOGGLE_ITEM': {
      const lists = state.lists.map(l => {
        if (l.id !== action.payload.listId) return l
        const items = l.items.map(i =>
          i.id === action.payload.itemId ? { ...i, checked: !i.checked } : i
        )
        return { ...l, items }
      })
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'REORDER_ITEMS': {
      const lists = state.lists.map(l => {
        if (l.id !== action.payload.listId) return l
        return { ...l, items: action.payload.items }
      })
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'REORDER_LISTS': {
      const newState = { ...state, lists: action.payload.lists }
      persist(newState)
      return newState
    }

    case 'CHECK_EXPIRED_PERIODS': {
      const now = new Date()
      const lists = state.lists.map(l => {
        if (l.period && l.periodStatus === 'active') {
          const endDate = new Date(l.period.endDate + 'T23:59:59')
          if (endDate < now) {
            return { ...l, periodStatus: 'ended_kept_open' }
          }
        }
        return l
      })
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'DELETE_UNARCHIVED_ITEMS_FOR_LIST': {
      const lists = state.lists.map(l => {
        if (l.id !== action.payload.listId) return l
        return { ...l, items: [] }
      })
      const newState = { ...state, lists }
      persist(newState)
      return newState
    }

    case 'CONVERT_ITEM_TO_SUBLIST': {
      const parent = state.lists.find(l => l.id === action.payload.listId)
      if (!parent) return state
      const item = parent.items.find(i => i.id === action.payload.itemId)
      if (!item) return state

      const subListId = uid()
      const newSubList = {
        id: subListId,
        name: item.name,
        colour: parent.colour,
        budgetCeiling: null,
        depth: parent.depth + 1,
        parentId: parent.id,
        createdAt: new Date().toISOString(),
        completedAt: null,
        isArchived: false,
        rolloverAmount: 0,
        period: null,
        periodStatus: 'active',
        featureOverrides: {
          quantityField: null, subLists: null, splitCalculator: null,
          budgetHistory: null, budgetRollover: null,
        },
        items: [{
          id: uid(),
          name: item.name,
          quantity: item.quantity || 1,
          unitPrice: item.unitPrice || 0,
          checked: item.checked || false,
          order: 0,
          createdAt: new Date().toISOString(),
        }],
        subListIds: [],
      }

      const updatedLists = state.lists.map(l => {
        if (l.id !== parent.id) return l
        return {
          ...l,
          items: l.items.filter(i => i.id !== item.id),
          subListIds: [...l.subListIds, subListId],
        }
      })
      const newState = { ...state, lists: [...updatedLists, newSubList] }
      persist(newState)
      return newState
    }

    case 'PUSH_UNDO':
      return { ...state, undoStack: action.payload }

    case 'CLEAR_UNDO':
      return { ...state, undoStack: null }

    default:
      return state
  }
}

let persistTimer = null
let currentUserRef = null

export function setCurrentUser(user) {
  currentUserRef = user
}

function persist(state) {
  if (persistTimer) clearTimeout(persistTimer)
  persistTimer = setTimeout(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch((err) => {
      console.warn('Sparrow: Failed to save data.', err)
    })
    if (currentUserRef) {
      scheduleSync(state, currentUserRef.id)
    }
  }, 50)
}

export function BudgetProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, getInitialState)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(async data => {
      let localState = null
      if (data) {
        try {
          const parsed = JSON.parse(data)
          if (parsed && typeof parsed === 'object') {
            localState = migrateState(parsed)
          }
        } catch (e) {
          console.warn('Sparrow: Failed to parse saved data.', e)
        }
      }

      try {
        const { supabase } = require('../services/supabase')
        if (supabase) {
          const { data: { session } } = await supabase.auth.getSession()
          const user = session?.user
          if (user) {
            setCurrentUser(user)
            const serverState = await pullFromServer(user.id)
            if (serverState && serverState.lists.length > 0) {
              if (!localState || localState.lists.length === 0) {
                dispatch({ type: 'HYDRATE', payload: serverState })
                AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(serverState))
                setHydrated(true)
                return
              }
            }
          }
        }
      } catch (e) {
        console.warn('Sparrow: Sync pull failed.', e.message)
      }

      if (localState) {
        dispatch({ type: 'HYDRATE', payload: localState })
      }
      setHydrated(true)
    }).catch(() => {
      setHydrated(true)
    })
  }, [])

  return (
    <BudgetStateContext.Provider value={state}>
      <BudgetDispatchContext.Provider value={dispatch}>
        <BudgetHydratedContext.Provider value={hydrated}>
          {children}
        </BudgetHydratedContext.Provider>
      </BudgetDispatchContext.Provider>
    </BudgetStateContext.Provider>
  )
}

function migrateState(saved) {
  if (!saved.schemaVersion || saved.schemaVersion < 2) {
    saved = migrateV1toV2(saved)
  }
  if (saved.schemaVersion < 3) {
    saved = migrateV2toV3(saved)
  }
  return saved
}

function migrateV1toV2(saved) {
  const lists = (saved.lists || []).map(l => ({
    id: l.id,
    name: l.name,
    colour: l.colour || '#007AFF',
    budgetCeiling: l.budget != null ? l.budget : null,
    depth: 0,
    parentId: null,
    createdAt: l.createdAt || new Date().toISOString(),
    completedAt: null,
    isArchived: false,
    rolloverAmount: 0,
    period: null,
    periodStatus: 'active',
    featureOverrides: {
      quantityField: null,
      subLists: null,
      splitCalculator: null,
      budgetHistory: null,
      budgetRollover: null,
    },
    items: (l.items || []).map((item, idx) => ({
      id: item.id,
      name: item.name || '',
      quantity: item.quantity || 1,
      unitPrice: item.price || 0,
      checked: item.checked || false,
      order: item.order != null ? item.order : idx,
      createdAt: item.createdAt || new Date().toISOString(),
    })),
    subListIds: [],
  }))
  return {
    schemaVersion: 2,
    lists,
  }
}

function migrateV2toV3(saved) {
  return {
    schemaVersion: 3,
    settings: {
      globalDefaults: { ...DEFAULT_GLOBAL_DEFAULTS },
    },
    lists: (saved.lists || []).map(l => ({
      ...l,
      featureOverrides: l.featureOverrides || {
        quantityField: null,
        subLists: null,
        splitCalculator: null,
        budgetHistory: null,
        budgetRollover: null,
      },
      period: l.period || null,
      periodStatus: l.periodStatus || 'active',
    })),
  }
}

export function useBudgetState() {
  return useContext(BudgetStateContext)
}

export function useBudgetDispatch() {
  return useContext(BudgetDispatchContext)
}
