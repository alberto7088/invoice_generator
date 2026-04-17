import { useCallback } from 'react'
import { supabase } from '@/lib/supabase'

export function useBankAccounts() {
  const fetchBankAccounts = useCallback(async () => {
    const { data, error } = await supabase
      .from('company_bank_accounts')
      .select(
        'id, currency, account_name, bank_name, bank_address, sort_code, account_number, bank_iban, bank_swift, bic, sort_order'
      )
      .order('sort_order', { ascending: true })
      .order('currency', { ascending: true })
    if (error) throw error
    return data ?? []
  }, [])

  const createBankAccount = useCallback(async (payload) => {
    const { data, error } = await supabase
      .from('company_bank_accounts')
      .insert(payload)
      .select('id')
      .single()
    if (error) throw error
    return data
  }, [])

  const updateBankAccount = useCallback(async (id, payload) => {
    const { error } = await supabase
      .from('company_bank_accounts')
      .update(payload)
      .eq('id', id)
    if (error) throw error
  }, [])

  const deleteBankAccount = useCallback(async (id) => {
    const { error } = await supabase
      .from('company_bank_accounts')
      .delete()
      .eq('id', id)
    if (error) throw error
  }, [])

  return { fetchBankAccounts, createBankAccount, updateBankAccount, deleteBankAccount }
}
