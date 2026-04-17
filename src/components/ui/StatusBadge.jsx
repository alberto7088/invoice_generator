import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const statusVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize',
  {
    variants: {
      status: {
        draft: 'bg-zinc-100 text-zinc-700',
        confirmed: 'bg-blue-100 text-blue-800',
        paid: 'bg-emerald-100 text-emerald-800',
      },
    },
    defaultVariants: {
      status: 'draft',
    },
  }
)

const KNOWN = ['draft', 'confirmed', 'paid']

export function StatusBadge({ status, className }) {
  const key = String(status ?? 'draft').toLowerCase()
  const variant = KNOWN.includes(key) ? key : 'draft'

  return (
    <span className={cn(statusVariants({ status: variant }), className)}>
      {variant}
    </span>
  )
}
