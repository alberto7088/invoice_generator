import { useCallback, useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useCompanySettings } from '@/hooks/useCompanySettings'
import { useBankAccounts } from '@/hooks/useBankAccounts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

const CURRENCIES = ['GBP', 'EUR', 'USD']

const emptyAccount = {
  currency: 'GBP',
  account_name: '',
  bank_name: '',
  bank_address: '',
  sort_code: '',
  account_number: '',
  bank_iban: '',
  bank_swift: '',
  bic: '',
}

const selectClass =
  'flex h-10 w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2'

export default function Settings() {
  const { fetchCompanySettings, saveCompanySettings } = useCompanySettings()
  const { fetchBankAccounts, createBankAccount, deleteBankAccount } = useBankAccounts()

  const [settingsId, setSettingsId] = useState(null)
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [vatNumber, setVatNumber] = useState('')
  const [email, setEmail] = useState('')
  const [contactLine, setContactLine] = useState('')
  const [savingSettings, setSavingSettings] = useState(false)
  const [settingsError, setSettingsError] = useState('')
  const [settingsSaved, setSettingsSaved] = useState(false)

  const [bankAccounts, setBankAccounts] = useState([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [newAccount, setNewAccount] = useState(emptyAccount)
  const [addingAccount, setAddingAccount] = useState(false)
  const [addError, setAddError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  const load = useCallback(async () => {
    const [settings, accounts] = await Promise.all([
      fetchCompanySettings(),
      fetchBankAccounts(),
    ])
    if (settings) {
      setSettingsId(settings.id)
      setName(settings.name ?? '')
      setAddress(settings.address ?? '')
      setVatNumber(settings.vat_number ?? '')
      setEmail(settings.email ?? '')
      setContactLine(settings.contact_line ?? '')
    }
    setBankAccounts(accounts)
  }, [fetchCompanySettings, fetchBankAccounts])

  useEffect(() => {
    load()
  }, [load])

  async function handleSaveSettings(e) {
    e.preventDefault()
    setSettingsError('')
    setSettingsSaved(false)
    setSavingSettings(true)
    try {
      await saveCompanySettings({
        id: settingsId,
        name: name.trim() || null,
        address: address.trim() || null,
        vat_number: vatNumber.trim() || null,
        email: email.trim() || null,
        contact_line: contactLine.trim() || null,
      })
      if (!settingsId) {
        const fresh = await fetchCompanySettings()
        if (fresh) setSettingsId(fresh.id)
      }
      setSettingsSaved(true)
    } catch (err) {
      setSettingsError(err.message ?? 'Could not save settings')
    } finally {
      setSavingSettings(false)
    }
  }

  async function handleAddAccount(e) {
    e.preventDefault()
    setAddError('')
    setAddingAccount(true)
    try {
      await createBankAccount({
        currency: newAccount.currency,
        account_name: newAccount.account_name.trim() || null,
        bank_name: newAccount.bank_name.trim() || null,
        bank_address: newAccount.bank_address.trim() || null,
        sort_code: newAccount.sort_code.trim() || null,
        account_number: newAccount.account_number.trim() || null,
        bank_iban: newAccount.bank_iban.trim() || null,
        bank_swift: newAccount.bank_swift.trim() || null,
        bic: newAccount.bic.trim() || null,
      })
      setNewAccount(emptyAccount)
      setShowAddForm(false)
      setBankAccounts(await fetchBankAccounts())
    } catch (err) {
      setAddError(err.message ?? 'Could not add account')
    } finally {
      setAddingAccount(false)
    }
  }

  async function handleDeleteAccount(id) {
    if (!window.confirm('Remove this bank account?')) return
    setDeletingId(id)
    try {
      await deleteBankAccount(id)
      setBankAccounts((prev) => prev.filter((a) => a.id !== id))
    } catch (err) {
      window.alert(err.message ?? 'Could not delete account')
    } finally {
      setDeletingId(null)
    }
  }

  function updateNew(field, value) {
    setNewAccount((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Settings</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Company details and bank accounts used on invoices.
        </p>
      </div>

      {/* ── Company info ── */}
      <Card className="border-zinc-100 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Company</CardTitle>
          <CardDescription>Shown in the header of every PDF invoice.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="co-name">Company name</Label>
                <Input
                  id="co-name"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setSettingsSaved(false) }}
                  placeholder="Acme Ltd"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="co-address">Address</Label>
                <Textarea
                  id="co-address"
                  value={address}
                  onChange={(e) => { setAddress(e.target.value); setSettingsSaved(false) }}
                  rows={3}
                  placeholder="Street, City, Postcode"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="co-vat">VAT / TIN number</Label>
                <Input
                  id="co-vat"
                  value={vatNumber}
                  onChange={(e) => { setVatNumber(e.target.value); setSettingsSaved(false) }}
                  placeholder="GB123456789"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="co-email">Contact email</Label>
                <Input
                  id="co-email"
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setSettingsSaved(false) }}
                  placeholder="billing@yourcompany.com"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="co-contact-line">Contact line on invoice</Label>
                <Input
                  id="co-contact-line"
                  value={contactLine}
                  onChange={(e) => { setContactLine(e.target.value); setSettingsSaved(false) }}
                  placeholder="e.g. Tel: +44 7700 900123  or  Contact: John Smith"
                />
                <p className="text-xs text-zinc-400">Shown as-is under your company name on PDFs. Leave blank to hide.</p>
              </div>
            </div>

            {settingsError ? (
              <p className="text-sm text-red-600">{settingsError}</p>
            ) : null}

            <div className="flex items-center gap-3">
              <Button type="submit" disabled={savingSettings}>
                {savingSettings ? 'Saving…' : 'Save company'}
              </Button>
              {settingsSaved ? (
                <span className="text-sm text-emerald-600">Saved</span>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* ── Bank accounts ── */}
      <Card className="border-zinc-100 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Bank accounts</CardTitle>
          <CardDescription>
            The PDF uses the account matching the invoice currency. Falls back to GBP, then
            the first account on the list.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {bankAccounts.length === 0 && !showAddForm ? (
            <p className="text-sm text-zinc-500">No bank accounts yet.</p>
          ) : null}

          {bankAccounts.map((acc) => (
            <div
              key={acc.id}
              className="flex items-start justify-between gap-4 rounded-lg border border-zinc-100 p-4"
            >
              <div className="space-y-0.5 text-sm">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs font-semibold text-zinc-700">
                    {acc.currency}
                  </span>
                  {acc.account_name ? (
                    <span className="font-medium text-zinc-900">{acc.account_name}</span>
                  ) : null}
                </div>
                {acc.bank_name ? (
                  <p className="text-zinc-600">Bank: {acc.bank_name}</p>
                ) : null}
                {acc.bank_address ? (
                  <p className="text-zinc-500 whitespace-pre-line">{acc.bank_address}</p>
                ) : null}
                {acc.sort_code ? (
                  <p className="text-zinc-600">Sort code: {acc.sort_code}</p>
                ) : null}
                {acc.account_number ? (
                  <p className="text-zinc-600">Account number: {acc.account_number}</p>
                ) : null}
                {acc.bank_iban ? (
                  <p className="text-zinc-600">IBAN: {acc.bank_iban}</p>
                ) : null}
                {acc.bank_swift ? (
                  <p className="text-zinc-600">SWIFT: {acc.bank_swift}</p>
                ) : null}
                {acc.bic ? (
                  <p className="text-zinc-600">BIC: {acc.bic}</p>
                ) : null}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={deletingId === acc.id}
                onClick={() => handleDeleteAccount(acc.id)}
                className="shrink-0 text-zinc-400 hover:text-red-600"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}

          {showAddForm ? (
            <form onSubmit={handleAddAccount} className="space-y-4 rounded-lg border border-zinc-200 p-4">
              <p className="text-sm font-medium text-zinc-900">New bank account</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="new-currency">Currency</Label>
                  <select
                    id="new-currency"
                    className={selectClass}
                    value={newAccount.currency}
                    onChange={(e) => updateNew('currency', e.target.value)}
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-account-name">Account label (optional)</Label>
                  <Input
                    id="new-account-name"
                    value={newAccount.account_name}
                    onChange={(e) => updateNew('account_name', e.target.value)}
                    placeholder="e.g. Main GBP account"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-bank-name">Bank name</Label>
                  <Input
                    id="new-bank-name"
                    value={newAccount.bank_name}
                    onChange={(e) => updateNew('bank_name', e.target.value)}
                    placeholder="Barclays"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="new-bank-address">Bank address</Label>
                  <Textarea
                    id="new-bank-address"
                    value={newAccount.bank_address}
                    onChange={(e) => updateNew('bank_address', e.target.value)}
                    rows={2}
                    placeholder="1 Churchill Place, London, E14 5HP"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-sort-code">Sort code</Label>
                  <Input
                    id="new-sort-code"
                    value={newAccount.sort_code}
                    onChange={(e) => updateNew('sort_code', e.target.value)}
                    placeholder="00-00-00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-account-number">Account number</Label>
                  <Input
                    id="new-account-number"
                    value={newAccount.account_number}
                    onChange={(e) => updateNew('account_number', e.target.value)}
                    placeholder="12345678"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="new-iban">IBAN</Label>
                  <Input
                    id="new-iban"
                    value={newAccount.bank_iban}
                    onChange={(e) => updateNew('bank_iban', e.target.value)}
                    placeholder="GB29 NWBK 6016 1331 9268 19"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-swift">SWIFT</Label>
                  <Input
                    id="new-swift"
                    value={newAccount.bank_swift}
                    onChange={(e) => updateNew('bank_swift', e.target.value)}
                    placeholder="BARCGB22"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-bic">BIC</Label>
                  <Input
                    id="new-bic"
                    value={newAccount.bic}
                    onChange={(e) => updateNew('bic', e.target.value)}
                    placeholder="BARCGB22XXX"
                  />
                </div>
              </div>

              {addError ? (
                <p className="text-sm text-red-600">{addError}</p>
              ) : null}

              <div className="flex gap-3">
                <Button type="submit" disabled={addingAccount}>
                  {addingAccount ? 'Adding…' : 'Add account'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => { setShowAddForm(false); setNewAccount(emptyAccount); setAddError('') }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAddForm(true)}
            >
              Add bank account
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
