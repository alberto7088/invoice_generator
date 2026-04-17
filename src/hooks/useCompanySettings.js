import { useCallback } from 'react'
import { supabase } from '@/lib/supabase'

export function useCompanySettings() {
  const fetchCompanySettings = useCallback(async () => {
    const { data, error } = await supabase
      .from('company_settings')
      .select('id, name, address, vat_number, email, contact_line, logo_url')
      .limit(1)
      .maybeSingle()

    if (error) throw error
    return data
  }, [])

  const saveCompanySettings = useCallback(async (payload) => {
    const { id, ...fields } = payload
    if (id) {
      const { error } = await supabase
        .from('company_settings')
        .update(fields)
        .eq('id', id)
      if (error) throw error
    } else {
      const { error } = await supabase
        .from('company_settings')
        .insert(fields)
      if (error) throw error
    }
  }, [])

  return { fetchCompanySettings, saveCompanySettings }
}
