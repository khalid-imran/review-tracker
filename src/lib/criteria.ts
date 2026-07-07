import { supabase } from './supabase'
import type { Criterion } from '../types'

export async function listCriteria(): Promise<Criterion[]> {
  const { data, error } = await supabase
    .from('criteria')
    .select('*')
    .eq('active', true)
    .order('sort_order')
  if (error) throw error
  return (data ?? []) as Criterion[]
}
