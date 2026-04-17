import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function StatCard({ label, value, delta, className }) {
  return (
    <Card className={cn('shadow-sm', className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-zinc-500">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold tracking-tight text-zinc-900">
          {value}
        </div>
        {delta != null && delta !== '' && (
          <p className="mt-1 text-xs text-zinc-500">{delta}</p>
        )}
      </CardContent>
    </Card>
  )
}
