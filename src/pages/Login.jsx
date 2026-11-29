import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, User } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { STAFF } from '../data/mock'
import { cn } from '../lib/utils'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')

  const handleLogin = () => {
    if (!selected) {
      setError('Please select a staff identity')
      return
    }
    const ok = login(selected)
    if (ok) navigate('/dashboard')
    else setError('Invalid staff')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-sky-900 p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500 shadow-lg shadow-sky-500/30">
            <Activity className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">RENALIS</h1>
          <p className="mt-1 text-sm text-slate-400">Clinical Telemetry & Session Management</p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-2xl">
          <h2 className="text-lg font-semibold text-slate-900 mb-1">Demo Login</h2>
          <p className="text-sm text-slate-500 mb-5">Select a staff identity to continue. JWT will be issued for the session.</p>

          <div className="space-y-2 mb-6">
            {STAFF.map((s) => (
              <button
                key={s.staff_id}
                onClick={() => { setSelected(s.staff_id); setError('') }}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-all',
                  selected === s.staff_id
                    ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-500/20'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                )}
              >
                <div className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full',
                  s.clinical_role === 'NURSE' && 'bg-emerald-100 text-emerald-700',
                  s.clinical_role === 'NEPHROLOGIST' && 'bg-violet-100 text-violet-700',
                  s.clinical_role === 'ADMIN' && 'bg-amber-100 text-amber-700'
                )}>
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-medium text-slate-900">{s.full_name}</div>
                  <div className="text-xs text-slate-500">
                    {s.clinical_role} · {s.shift_group} · {s.license_no}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
          )}

          <button
            onClick={handleLogin}
            className="w-full rounded-xl bg-sky-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 transition-colors"
          >
            Sign in
          </button>

          <p className="mt-4 text-center text-xs text-slate-400">
            University prototype · No passwords required
          </p>
        </div>
      </div>
    </div>
  )
}
