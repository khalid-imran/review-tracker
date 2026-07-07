import { supabase } from '../../lib/supabase'
import type { Rating, RatingInput } from '../../types'

export async function getRatingsForDate(date: string): Promise<Rating[]> {
  const { data, error } = await supabase.from('ratings').select('*').eq('rating_date', date)
  if (error) throw error
  return (data ?? []) as Rating[]
}

export async function upsertRatings(rows: RatingInput[]): Promise<void> {
  if (!rows.length) return
  const { error } = await supabase
    .from('ratings')
    .upsert(rows, { onConflict: 'employee_id,criterion_id,rating_date' })
  if (error) throw error
}

export async function clearEmployeeDay(employeeId: string, date: string): Promise<void> {
  const { error } = await supabase
    .from('ratings')
    .delete()
    .eq('employee_id', employeeId)
    .eq('rating_date', date)
  if (error) throw error
}

const PAGE_SIZE = 1000

/** Fetches every rating in [from, to], paging past Supabase's 1000-row cap. */
export async function getRatingsInRange(from: string, to: string): Promise<Rating[]> {
  const all: Rating[] = []
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('ratings')
      .select('*')
      .gte('rating_date', from)
      .lte('rating_date', to)
      .order('rating_date')
      .order('id')
      .range(offset, offset + PAGE_SIZE - 1)
    if (error) throw error
    const page = (data ?? []) as Rating[]
    all.push(...page)
    if (page.length < PAGE_SIZE) break
  }
  return all
}
