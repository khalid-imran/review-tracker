import { supabase } from '../../lib/supabase'
import type { Employee } from '../../types'

export async function listEmployees(): Promise<Employee[]> {
  const { data, error } = await supabase.from('employees').select('*').order('name')
  if (error) throw error
  return (data ?? []) as Employee[]
}

export async function addEmployee(name: string, title: string | null): Promise<Employee> {
  const { data, error } = await supabase
    .from('employees')
    .insert({ name, title })
    .select()
    .single()
  if (error) throw error
  return data as Employee
}

export async function updateEmployee(
  id: string,
  patch: Partial<Pick<Employee, 'name' | 'title' | 'active'>>,
): Promise<void> {
  const { error } = await supabase.from('employees').update(patch).eq('id', id)
  if (error) throw error
}

export async function deleteEmployee(id: string): Promise<void> {
  const { error } = await supabase.from('employees').delete().eq('id', id)
  if (error) throw error
}
