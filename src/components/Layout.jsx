import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Calendar,
  Cpu,
  UserCog,
  LogOut,
  Activity,
} from 'lucide-react'
import { useAuth } from '../lib/auth'
import { cn } from '../lib/utils'

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['NURSE', 'NEPHROLOGIST', 'ADMIN'] },
  { to: '/patients', label: 'Patients', icon: Users, roles: ['NURSE', 'NEPHROLOGIST', 'ADMIN'] },
  { to: '/sessions/schedule', label: 'Sessions', icon: Calendar, roles: ['NURSE', 'NEPHROLOGIST'] },
  { to: '/machines', label: 'Machines', icon: Cpu, roles: ['NURSE', 'NEPHROLOGIST', 'ADMIN'] },
  { to: '/staff', label: 'Staff', icon: UserCog, roles: ['ADMIN'] },
]

export default function Layout() {
  const { user, logout, hasRole } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex h-full min-h-screen bg-slate-100">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 flex w-56 flex-col bg-slate-900 text-white shadow-xl">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-700/50 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight">RENALIS</span>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV.filter((item) => hasRole(...item.roles)).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                )
              }
            >
              <item.icon className="h-5 w-5 shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-700/50 p-4">
          <div className="mb-3 truncate text-sm">
            <div className="font-medium text-white">{user?.full_name}</div>
            <div className="text-xs text-slate-400">role: {user?.clinical_role}</div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="ml-56 flex flex-1 flex-col min-h-screen">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white/90 px-6 backdrop-blur">
          <div className="text-sm text-slate-500">
            <span className="font-medium text-slate-700">{user?.full_name}</span>
            <span className="mx-2 text-slate-300">|</span>
            <span className="uppercase tracking-wide text-xs font-semibold text-slate-500">
              {user?.clinical_role}
            </span>
          </div>
          <div className="text-xs text-slate-400">Sat 28 Nov 2026 · Asia/Dhaka</div>
        </header>

        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
