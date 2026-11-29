import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import StatusBadge from '../components/StatusBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import { SESSIONS, PATIENTS } from '../data/mock'
import { formatTime, cn } from '../lib/utils'

export default function SessionDetail() {
  const { id } = useParams()
  const session = SESSIONS.find((s) => s.session_id === Number(id)) || {
    session_id: Number(id),
    patient_id: 103,
    patient_name: 'Shuvo Das',
    machine_id: 8,
    bay_number: 8,
    session_status: 'ACTIVE',
    actual_start: '2026-11-28T08:04:00Z',
    planned_duration_min: 240,
    pre_weight_kg: 74.1,
    target_uf_volume_ml: 2900,
    dry_weight_kg: 71.2,
  }
  const patient = PATIENTS.find((p) => p.patient_id === session.patient_id)

  const [postWeight, setPostWeight] = useState(71.6)
  const [outcome, setOutcome] = useState('COMPLETED')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [emergency, setEmergency] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [closed, setClosed] = useState(false)

  const isActive = session.session_status === 'ACTIVE' && !closed
  const resultKg = postWeight - (session.pre_weight_kg || 74.1)
  const targetKg = -((session.target_uf_volume_ml || 2900) / 1000)

  const doClose = async () => {
    setSubmitting(true)
    await new Promise((r) => setTimeout(r, 700))
    setSubmitting(false)
    setConfirmOpen(false)
    setClosed(true)
  }

  if (closed) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <div className="text-2xl font-bold text-emerald-800">Session closed</div>
        <p className="mt-2 text-emerald-700">
          Session #{session.session_id} is now {outcome}. Machine moved to STERILIZING.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/dashboard"
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Dashboard
          </Link>
          <Link
            to="/machines"
            className="rounded-xl border border-emerald-300 bg-white px-5 py-2.5 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
          >
            Machines board
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link to="/dashboard" className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-sky-600">
          <ArrowLeft className="h-4 w-4" /> Dashboard
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">Session #{session.session_id}</h1>
          <StatusBadge status={session.session_status} />
        </div>
      </div>

      {/* Status pipeline */}
      <div className="flex items-center gap-2 text-sm">
        {['SCHEDULED', 'ACTIVE', 'COMPLETED'].map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <span
              className={cn(
                'rounded-full px-3 py-1 font-medium',
                session.session_status === s || (s === 'ACTIVE' && isActive)
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 text-slate-500'
              )}
            >
              {s}
            </span>
            {i < 2 && <span className="text-slate-300">→</span>}
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Info */}
        <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-slate-500">Patient</dt>
              <dd className="font-semibold text-slate-900">
                {session.patient_name}
                {patient?.hcv_status === 'POSITIVE' && (
                  <span className="ml-1 text-xs text-rose-600">(HCV+)</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Machine / Bay</dt>
              <dd className="font-semibold text-slate-900">
                MX-0{session.machine_id || 8} / Bay {session.bay_number}
                {session.bay_number === 8 && <span className="ml-1 text-xs text-rose-600">(isolation)</span>}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Started</dt>
              <dd className="font-medium">{formatTime(session.actual_start)} (elapsed ~3 h 41 m)</dd>
            </div>
            <div>
              <dt className="text-slate-500">Planned</dt>
              <dd className="font-medium">{session.planned_duration_min / 60} h → expected end ~12:04</dd>
            </div>
            <div>
              <dt className="text-slate-500">Pre-weight / Dry</dt>
              <dd className="font-medium">{session.pre_weight_kg} / {session.dry_weight_kg || patient?.dry_weight_kg} kg</dd>
            </div>
            <div>
              <dt className="text-slate-500">Target UF</dt>
              <dd className="font-medium">{(session.target_uf_volume_ml || 0).toLocaleString()} ml</dd>
            </div>
            <div>
              <dt className="text-slate-500">Alerts</dt>
              <dd className="font-medium">0 active <span className="text-xs text-slate-400">(Sprint 2+ fills this)</span></dd>
            </div>
          </dl>
        </div>

        {/* Close panel */}
        {isActive && (
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-semibold text-slate-800">Close session</h2>
            <div>
              <label className="text-xs font-semibold uppercase text-slate-500">POST-WEIGHT (kg) *</label>
              <input
                type="number"
                step="0.1"
                value={postWeight}
                onChange={(e) => setPostWeight(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase text-slate-500">OUTCOME</label>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                <option value="COMPLETED">OK / COMPLETED</option>
                <option value="ABORTED">ABORTED</option>
              </select>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-sm">
              Result: <span className="font-semibold">{resultKg.toFixed(1)} kg</span>
              <span className="text-slate-400"> (target {targetKg.toFixed(1)} kg)</span>
            </div>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => { setEmergency(false); setConfirmOpen(true) }}
                className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
              >
                Finalize & close
              </button>
              <button
                onClick={() => { setEmergency(true); setOutcome('ABORTED'); setConfirmOpen(true) }}
                className="w-full rounded-xl border border-red-200 bg-red-50 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100"
              >
                Emergency stop
              </button>
            </div>
          </div>
        )}
      </div>

      {/* What the DB does */}
      <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-5 text-sm text-sky-900">
        <h3 className="font-semibold mb-2">What the database does on close (one transaction)</h3>
        <ol className="list-decimal list-inside space-y-1 text-sky-800">
          <li>session → COMPLETED, actual_end = now(), post_weight saved</li>
          <li>machine MX-08 → STERILIZING, total_operating_hours += elapsed</li>
          <li>NOTIFY 'SESSION_CLOSED' (Sprint 2 consumers)</li>
          <li>Hooks left open: block if CRITICAL alert open (S4), stability stats + baseline update (S5)</li>
        </ol>
        <p className="mt-3 text-xs text-sky-600">
          Machine then appears as STERILIZING on the board; admin/nurse presses 'Sterilization complete' to return it to AVAILABLE.
        </p>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={emergency ? 'Emergency stop?' : 'Finalize & close?'}
        message={
          emergency
            ? `Abort session for ${session.patient_name}? Machine will still go to STERILIZING.`
            : `Close session for ${session.patient_name} with post-weight ${postWeight} kg (outcome: ${outcome})?`
        }
        confirmLabel={emergency ? 'Emergency stop' : 'Finalize & close'}
        danger={emergency}
        onConfirm={doClose}
        onCancel={() => setConfirmOpen(false)}
        loading={submitting}
      />
    </div>
  )
}
