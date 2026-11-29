import { Link } from 'react-router-dom'
import { Plus, RefreshCw } from 'lucide-react'
import BayCard from '../components/BayCard'
import StatusBadge from '../components/StatusBadge'
import { MACHINES, SESSIONS } from '../data/mock'
import { formatTime, formatDuration } from '../lib/utils'

export default function Dashboard() {
  const active = MACHINES.filter((m) => m.operational_status === 'IN_USE').length
  const available = MACHINES.filter((m) => m.operational_status === 'AVAILABLE').length
  const sterilizing = MACHINES.filter((m) => m.operational_status === 'STERILIZING').length
  const scheduledToday = SESSIONS.filter((s) => s.session_status === 'SCHEDULED').length

  const todaySchedule = SESSIONS.filter((s) => s.session_status === 'SCHEDULED')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ward Overview</h1>
          <p className="mt-0.5 text-sm text-slate-500 flex items-center gap-2">
            <RefreshCw className="h-3.5 w-3.5" />
            Auto-refresh 10 s · Sat 28 Nov 2026
          </p>
        </div>
        <Link
          to="/sessions/schedule"
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Schedule session
        </Link>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <KpiCard value={active} label="Active sessions" color="blue" />
        <KpiCard value={available} label="Machines available" color="emerald" />
        <KpiCard value={sterilizing} label="Sterilizing" color="amber" />
        <KpiCard value={scheduledToday} label="Scheduled today" color="violet" />
      </div>

      {/* Bay board */}
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Bay board <span className="font-normal text-slate-400">(vw_machine_board)</span>
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {MACHINES.map((m) => (
            <BayCard key={m.machine_id} machine={m} />
          ))}
        </div>
      </section>

      {/* Today's schedule */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-800">
            Today's schedule <span className="font-normal text-slate-400">(SCHEDULED sessions)</span>
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3">Time</th>
                <th className="px-5 py-3">Patient</th>
                <th className="px-5 py-3">Duration</th>
                <th className="px-5 py-3">Nurse</th>
                <th className="px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {todaySchedule.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                    No scheduled sessions for today
                  </td>
                </tr>
              ) : (
                todaySchedule.map((s) => (
                  <tr key={s.session_id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3 font-medium text-slate-900">{formatTime(s.scheduled_start)}</td>
                    <td className="px-5 py-3 text-slate-800">{s.patient_name}</td>
                    <td className="px-5 py-3 text-slate-600">
                      {formatDuration(s.planned_duration_min)}
                      {s.planned_duration_min === 120 && (
                        <span className="ml-1 text-xs text-slate-400">(1st)</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-slate-600">{s.nurse_name}</td>
                    <td className="px-5 py-3">
                      <Link
                        to={`/sessions/${s.session_id}/start`}
                        className="inline-flex items-center rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100 transition-colors"
                      >
                        Start
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function KpiCard({ value, label, color }) {
  const colors = {
    blue: 'from-blue-500 to-blue-600',
    emerald: 'from-emerald-500 to-emerald-600',
    amber: 'from-amber-500 to-amber-600',
    violet: 'from-violet-500 to-violet-600',
  }
  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
      <div className={`text-3xl font-bold bg-gradient-to-r ${colors[color]} bg-clip-text text-transparent`}>
        {value}
      </div>
      <div className="mt-1 text-sm text-slate-500">{label}</div>
    </div>
  )
}
