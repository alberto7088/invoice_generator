import { Outlet } from 'react-router-dom'
import { Sidebar } from '@/components/layout/Sidebar'

export function AppLayout({ onSignOut }) {
  return (
    <div className="flex min-h-screen bg-zinc-50">
      <Sidebar onSignOut={onSignOut} />
      <main className="flex-1 overflow-auto">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
