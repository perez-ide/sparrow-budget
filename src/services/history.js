import { supabase } from './supabase'

export async function recordEdit(listId, userId, action, snapshot, diff) {
  if (!supabase || !userId) return
  try {
    await supabase.from('edit_history').insert({
      list_id: listId,
      user_id: userId,
      action,
      snapshot,
      diff: diff || null,
    })
  } catch (e) {
    console.warn('Sparrow: failed to record edit history', e.message)
  }
}

export async function computeDiff(listId, currentItems) {
  if (!supabase) return { action: 'update', diff: null }
  try {
    const { data: last } = await supabase
      .from('edit_history')
      .select('snapshot')
      .eq('list_id', listId)
      .order('created_at', { ascending: false })
      .limit(1)

    const prevItems = last?.[0]?.snapshot?.items || []
    const currItems = currentItems || []

    const prevMap = new Map(prevItems.map(i => [i.id, i]))
    const currMap = new Map(currItems.map(i => [i.id, i]))

    const added = currItems.filter(i => !prevMap.has(i.id))
    const deleted = prevItems.filter(i => !currMap.has(i.id))
    const modified = currItems.filter(i => {
      const prev = prevMap.get(i.id)
      return prev && (prev.name !== i.name || prev.checked !== i.checked || prev.quantity !== i.quantity || prev.unitPrice !== i.unitPrice)
    })

    let action = 'update'
    if (added.length > 0 && deleted.length === 0 && modified.length === 0) action = 'add_items'
    else if (deleted.length > 0 && added.length === 0 && modified.length === 0) action = 'delete_items'
    else if (added.length > 0 && deleted.length > 0) action = 'add_delete_items'

    const diff = {
      added: added.map(i => ({ id: i.id, name: i.name })),
      deleted: deleted.map(i => ({ id: i.id, name: i.name })),
      modified: modified.map(i => ({ id: i.id, name: i.name })),
    }

    return { action, diff }
  } catch {
    return { action: 'update', diff: null }
  }
}

export function formatDiffText(diff) {
  if (!diff) return null
  const parts = []
  if (diff.added?.length) parts.push(`Added: ${diff.added.map(i => i.name).join(', ')}`)
  if (diff.deleted?.length) parts.push(`Deleted: ${diff.deleted.map(i => i.name).join(', ')}`)
  if (diff.modified?.length) parts.push(`Updated: ${diff.modified.map(i => i.name).join(', ')}`)
  return parts.join(' · ')
}

export async function fetchHistory(listId) {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('edit_history')
    .select('*')
    .eq('list_id', listId)
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) {
    console.warn('Sparrow: failed to fetch edit history', error.message)
    return []
  }
  return data || []
}

async function resolveUserName(userId) {
  if (!supabase) return userId
  const { data } = await supabase
    .from('profiles')
    .select('email')
    .eq('id', userId)
    .single()
  return data?.email || userId
}

async function resolveUserEmail(userId) {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('email')
    .eq('id', userId)
    .single()
  if (error || !data) return null
  return data.email
}

export async function findUserByEmail(email) {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email')
    .eq('email', email)
    .single()
  if (error || !data) return null
  return data
}

export async function shareList(listId, email, sharedByUserId) {
  if (!supabase || !sharedByUserId) return { error: 'Not signed in' }

  const user = await findUserByEmail(email)
  if (!user) return { error: 'No user found with that email' }
  if (user.id === sharedByUserId) return { error: 'Cannot share a list with yourself' }

  const { data: existing } = await supabase
    .from('list_shares')
    .select('id')
    .eq('list_id', listId)
    .eq('shared_with_email', email)
    .single()

  if (existing) return { error: 'Already shared with this user' }

  const { error } = await supabase.from('list_shares').insert({
    list_id: listId,
    shared_with_email: email,
    shared_with_user_id: user.id,
    shared_by_user_id: sharedByUserId,
    permission: 'edit',
  })

  if (error) return { error: error.message }
  return { success: true }
}

export async function removeShare(shareId, userId) {
  if (!supabase) return
  await supabase.from('list_shares').delete().eq('id', shareId).eq('shared_by_user_id', userId)
}

export async function fetchShares(listId) {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('list_shares')
    .select('*')
    .eq('list_id', listId)
  if (error) {
    console.warn('Sparrow: failed to fetch shares', error.message)
    return []
  }
  return data || []
}
