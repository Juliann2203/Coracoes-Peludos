import { supabase } from '../lib/supabase'
import type { Animal, Statistics } from '../types'

export async function getStatistics(): Promise<Statistics | null> { if (!supabase) return null; const { data, error } = await supabase.rpc('get_public_statistics'); if (error) throw error; return Array.isArray(data) ? data[0] : data }
export async function getAnimals(filters: Record<string, string> = {}): Promise<Animal[]> {
  if (!supabase) return []
  let query = supabase.from('animals_public').select('*').order('created_at', { ascending: false })
  if (filters.species) query = query.eq('species', filters.species)
  if (filters.size) query = query.eq('size', filters.size)
  if (filters.gender) query = query.eq('gender', filters.gender)
  if (filters.state) query = query.eq('state', filters.state)
  if (filters.city) query = query.ilike('city', `%${filters.city}%`)
  if (filters.search) query = query.or(`name.ilike.%${filters.search}%,breed.ilike.%${filters.search}%`)
  const { data, error } = await query; if (error) throw error; return data as Animal[]
}
export async function getAnimal(id: string): Promise<Animal | null> { if (!supabase) return null; const { data, error } = await supabase.from('animals_public').select('*').eq('id', id).single(); if (error) throw error; return data as Animal }
