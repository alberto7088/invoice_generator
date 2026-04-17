import { useCallback, useEffect, useState } from 'react'
import { useClients } from '@/hooks/useClients'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDate } from '@/lib/utils'

function emptyToNull(v) {
  const t = v?.trim()
  return t ? t : null
}

export default function Clients() {
  const { fetchClients, createClient } = useClients()
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [listError, setListError] = useState('')
  const [formError, setFormError] = useState('')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [companyNumber, setCompanyNumber] = useState('')
  const [vatNumber, setVatNumber] = useState('')
  const [country, setCountry] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setListError('')
    try {
      const data = await fetchClients()
      setClients(data)
    } catch (e) {
      setListError(e.message ?? 'Failed to load clients')
      setClients([])
    } finally {
      setLoading(false)
    }
  }, [fetchClients])

  useEffect(() => {
    load()
  }, [load])

  async function handleAddClient(e) {
    e.preventDefault()
    setFormError('')
    if (!name.trim()) {
      setFormError('Name is required.')
      return
    }
    setSaving(true)
    try {
      await createClient({
        name: name.trim(),
        email: emptyToNull(email),
        address: emptyToNull(address),
        company_number: emptyToNull(companyNumber),
        vat_number: emptyToNull(vatNumber),
        country: emptyToNull(country),
      })
      setName('')
      setEmail('')
      setAddress('')
      setCompanyNumber('')
      setVatNumber('')
      setCountry('')
      await load()
    } catch (err) {
      setFormError(err.message ?? 'Could not create client')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Clients
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Add companies or people you invoice. They appear when creating invoices.
        </p>
      </div>

      {listError ? (
        <p className="rounded-md border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800">
          {listError}
        </p>
      ) : null}

      <Card className="border-zinc-100 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Add client</CardTitle>
          <CardDescription>
            Only the name is required; other fields are optional.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleAddClient}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div className="space-y-2 sm:col-span-2 lg:col-span-1">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Client or company name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="billing@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Country"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, city, postal code"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="company_number">Company number</Label>
              <Input
                id="company_number"
                value={companyNumber}
                onChange={(e) => setCompanyNumber(e.target.value)}
                placeholder="Companies House no. (optional)"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="vat">VAT number</Label>
              <Input
                id="vat"
                value={vatNumber}
                onChange={(e) => setVatNumber(e.target.value)}
                placeholder="VAT / tax ID"
              />
            </div>
            <div className="flex items-end sm:col-span-2 lg:col-span-3">
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving…' : 'Add client'}
              </Button>
            </div>
            {formError ? (
              <p
                className="text-sm text-red-600 sm:col-span-2 lg:col-span-3"
                role="alert"
              >
                {formError}
              </p>
            ) : null}
          </form>
        </CardContent>
      </Card>

      <section className="rounded-lg border border-zinc-100 bg-white shadow-sm">
        <div className="border-b border-zinc-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-zinc-900">All clients</h2>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Country</TableHead>
              <TableHead>Company #</TableHead>
              <TableHead>VAT</TableHead>
              <TableHead>Added</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={6}
                  className="h-24 text-center text-sm text-zinc-500"
                >
                  Loading…
                </TableCell>
              </TableRow>
            ) : clients.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={6}
                  className="h-24 text-center text-sm text-zinc-500"
                >
                  No clients yet. Use the form above to add one.
                </TableCell>
              </TableRow>
            ) : (
              clients.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-zinc-600">
                    {c.email ?? '—'}
                  </TableCell>
                  <TableCell className="text-zinc-600">
                    {c.country ?? '—'}
                  </TableCell>
                  <TableCell className="text-zinc-600 font-mono text-xs">
                    {c.company_number ?? '—'}
                  </TableCell>
                  <TableCell className="text-zinc-600 font-mono text-xs">
                    {c.vat_number ?? '—'}
                  </TableCell>
                  <TableCell className="text-zinc-500">
                    {formatDate(c.created_at)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </section>
    </div>
  )
}
