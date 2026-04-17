import { Trash2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { emptyRow } from '@/lib/invoiceLineItems'

const selectClass =
  'flex h-10 w-full min-w-[6.5rem] rounded-md border border-zinc-200 bg-white px-2 py-2 text-sm text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2'

function qtyLabel(rateType) {
  return rateType === 'daily' ? 'Days' : 'Hours'
}

function rateLabel(rateType) {
  return rateType === 'daily' ? 'Daily rate' : 'Hourly rate'
}

export function LineItemsEditor({ lines, onChange }) {
  function setLine(index, patch) {
    onChange(
      lines.map((row, i) => (i === index ? { ...row, ...patch } : row))
    )
  }

  function addRow() {
    onChange([...lines, emptyRow()])
  }

  function removeRow(index) {
    if (lines.length <= 1) return
    onChange(lines.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>Line items</Label>
        <Button type="button" variant="outline" size="sm" onClick={addRow}>
          <Plus className="size-4" />
          Add line
        </Button>
      </div>
      <p className="text-xs text-zinc-500">
        Each line: choose <strong>hourly</strong> or <strong>daily</strong> billing, describe the work,
        then enter {qtyLabel('hourly').toLowerCase()} or {qtyLabel('daily').toLowerCase()} and the matching rate.
        Line total is still quantity × rate (before invoice tax).
      </p>
      <div className="space-y-4 rounded-md border border-zinc-200 bg-zinc-50/50 p-3">
        {lines.map((row, index) => {
          const rt = row.rate_type === 'daily' ? 'daily' : 'hourly'
          return (
            <div
              key={row.localKey}
              className="grid gap-3 border-b border-zinc-100 pb-4 last:border-0 last:pb-0 lg:grid-cols-[7rem_1fr_5.5rem_6.5rem_auto] lg:items-end"
            >
              <div className="space-y-1.5">
                <Label className="text-xs text-zinc-500">Billing</Label>
                <select
                  className={selectClass}
                  value={rt}
                  onChange={(e) =>
                    setLine(index, {
                      rate_type: e.target.value === 'daily' ? 'daily' : 'hourly',
                    })
                  }
                  aria-label="Hourly or daily rate"
                >
                  <option value="hourly">Hourly</option>
                  <option value="daily">Daily</option>
                </select>
              </div>
              <div className="space-y-1.5 lg:min-w-0">
                <Label className="text-xs text-zinc-500">Description</Label>
                <Input
                  placeholder="What was delivered"
                  value={row.description}
                  onChange={(e) =>
                    setLine(index, { description: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-zinc-500">{qtyLabel(rt)}</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  placeholder={rt === 'daily' ? 'Days' : 'Hours'}
                  value={row.quantity}
                  onChange={(e) => setLine(index, { quantity: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-zinc-500">{rateLabel(rt)}</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={row.unit_price}
                  onChange={(e) => setLine(index, { unit_price: e.target.value })}
                />
              </div>
              <div className="flex items-end justify-end lg:pb-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-zinc-500 hover:text-red-600"
                  disabled={lines.length <= 1}
                  onClick={() => removeRow(index)}
                  aria-label="Remove line"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
