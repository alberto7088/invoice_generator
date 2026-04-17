import { useCallback } from 'react'
import { supabase } from '@/lib/supabase'

export function useClients() {
  const fetchClients = useCallback(async () => {
    const { data, error } = await supabase
      .from('clients')
      .select(
        'id, name, email, address, vat_number, company_number, country, created_at'
      )
      .order('name', { ascending: true })

    if (error) throw error
    return data ?? []
  }, [])

  const createClient = useCallback(async ({ name, ...rest }) => {
    const { data, error } = await supabase
      .from('clients')
      .insert({ name, ...rest })
      .select('id, name')
      .single()

    if (error) throw error
    return data
  }, [])

  return { fetchClients, createClient }
}
