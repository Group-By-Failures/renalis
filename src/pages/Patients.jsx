import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import StatusBadge from '../components/StatusBadge'
import { PATIENTS, getAge } from '../data/mock'
import { useAuth } from '../lib/auth'
import { cn } from '../lib/utils'

export default function Patients() {
  const { hasRole } = useAuth()
  const [q, setQ] = useState('')
  const [blood, setBlood] = useState('All')
  const [hcv, setHcv] = useState('All')
  const [active, setActive] = useState('Yes')
  const [page, setPage] = useState(1)
  const pageSize = 20

  const filtered = useMemo(() => {
    return PATIENTS.filter((p) => {
      if (q && !p.full_name.toLowerCase().includes(q.toLowerCase())) return false
      if (blood !== 'All' && p.blood_group !== blood) return false
      if (hcv !== 'All' && p.hcv_status !== hcv) return false
      if (active === 'Yes' && !p.is_active) return false
      if (active === 'No' && p.is_active) return false
      return true
    })
  }, [q, blood, hcv, active])

  const total = filtered.length
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const items = filtered.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Patients</h1>
        {hasRole('NEPHROLOGIST', 'ADMIN') && (
          <Link
            to="/patients/new"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700"
          >
            <Plus className="h-4 w-4" />
            Register patient
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex-1 min-w-[200px]">
          <label className="mb-1 block text-xs font-medium text-slate-500">SEARCH (name, trigram)</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1) }}
              placeholder="Search by name…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>
        </div>
        <FilterSelect label="BLOOD GROUP" value={blood} onChange={setBlood} options={['All', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']} />
        <FilterSelect label="HCV STATUS" value={hcv} onChange={setHcv} options={['All', 'NEGATIVE', 'POSITIVE', 'UNKNOWN']} />
        <FilterSelect label="ACTIVE" value={active} onChange={setActive} options={['Yes', 'No', 'All']} />
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Full name</th>
                <th className="px-4 py-3">Age</th>
                <th className="px-4 py-3">Blood</th>
                <th className="px-4 py-3">Dry wt (kg)</th>
                <th className="px-4 py-3">HCV</th>
                <th className="px-4 py-3">Sessions</th>
                <th className="px-4 py-3">Last session</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((p) => (
                <tr key={p.patient_id} className="hover:bg-sky-50/50 transition-colors">
                  <td className="px-4 py-3 text-slate-500">{p.patient_id}</td>
                  <td className="px-4 py-3">
                    <Link to={`/patients/${p.patient_id}`} className="font-medium text-sky-700 hover:underline">
                      {p.full_name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{getAge(p.date_of_birth)}</td>
                  <td className="px-4 py-3 text-slate-700">{p.blood_group}</td>
                  <td className="px-4 py-3 text-slate-700">{p.dry_weight_kg.toFixed(1)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.hcv_status} size="sm" />
                  </td>
                  <td className="px-4 py-3 text-slate-700">{p.session_count}</td>
                  <td className="px-4 py-3 text-slate-500">{p.last_session || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm text-slate-500">
          <span>
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
          </span>
          <div className="flex items-center gap-1">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 hover:bg-slate-50 disabled:opacity-40"
            >
              ‹ Prev
            </button>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => setPage(n)}
                className={cn(
                  'rounded-lg px-3 py-1.5 font-medium',
                  n === page ? 'bg-sky-600 text-white' : 'border border-slate-200 hover:bg-slate-50'
                )}
              >
                {n}
              </button>
            ))}
            <button
              disabled={page >= pages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 hover:bg-slate-50 disabled:opacity-40"
            >
              Next ›
            </button>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-400 italic">
        Rules: row click → profile; HCV UNKNOWN blocks session start until a nephrologist records screening; GET /patients?q=&page=&size=
      </p>
    </div>
  )
}

function FilterSelect({ label, value, onChange, options }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-slate-500">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
      >
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </div>
  )
}
