import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'

export type AccountType = 'adopter' | 'organization' | 'admin'
export type AppProfile = { id: string; name: string; account_type: AccountType }

export async function fetchProfile(userId: string): Promise<AppProfile | null> {
  if (!supabase) return null
  const { data } = await supabase.from('profiles').select('id,name,account_type').eq('user_id', userId).maybeSingle()
  return (data as AppProfile | null) ?? null
}

export const dashboardPath = (type?: AccountType) => (type === 'organization' ? '/ong/painel' : '/painel')

// Só aceita caminhos internos (evita redirecionar para sites externos)
export function safeRedirect(value: string | null): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null
  return value
}

export async function signOut() {
  await supabase?.auth.signOut()
  window.location.href = '/'
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<AppProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    let active = true
    const load = async (s: Session | null) => {
      const p = s ? await fetchProfile(s.user.id) : null
      if (!active) return
      setSession(s); setProfile(p); setLoading(false)
    }
    supabase.auth.getSession().then(({ data }) => load(data.session))
    // setTimeout evita travar o cliente ao fazer consultas dentro do callback de auth
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => { setTimeout(() => load(s), 0) })
    return () => { active = false; sub.subscription.unsubscribe() }
  }, [])

  return { session, profile, loading }
}
