import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Plus, Pencil } from 'lucide-react'
import StatusBadge from '../components/StatusBadge'
import { PATIENTS, COMORBIDITIES, SESSION_HISTORY, getAge } from '../data/mock'
import { useAuth } from '../lib/auth'
import { formatDate } from '../lib/utils'
import { cn } from '../lib/utils'

export default function PatientProfile() {
  const { id } = useParams()
  const { hasRole } = useAuth()
  const [tab, setTab] = useState('overview')
  const patient = PATIENTS.find((p) => p.patient_id === Number(id))
  const comorbidities = COMORBIDITIES[id] || []
  const history = SESSION_HISTORY[id] || []

  if (!patient) {
    return (
      <div className="text-center py-20 text-slate-500">
        Patient not found. <Link to="/patients" className="text-sky-600 hover:underline">Back to list</Link>
      </div>
    )
  }

  const canEdit = hasRole('NEPHROLOGIST', 'ADMIN')

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/patients" className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-sky-600">
            <ArrowLeft className="h-4 w-4" /> Patients
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{patient.full_name}</h1>
            {patient.hcv_status === 'POSITIVE' && (
              <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">
                HCV POSITIVE — isolation unit only
              </span>
            )}
            {patient.hcv_status === 'UNKNOWN' && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">
                HCV UNKNOWN — screening required
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {canEdit && (
            <button className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <Pencil className="h-4 w-4" /> Edit
            </button>
          )}
          <Link
            to={`/sessions/schedule?patient=${patient.patient_id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700"
          >
            <Plus className="h-4 w-4" /> Schedule
          </Link>
        </div>
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <InfoCard label="Age / DOB" value={`${getAge(patient.date_of_birth)} (${patient.date_of_birth})`} />
        <InfoCard label="Blood group" value={patient.blood_group} />
        <InfoCard label="Dry weight" value={`${patient.dry_weight_kg} kg`} />
        <InfoCard label="Baseline BP" value={`${patient.rolling_baseline_sbp} / ${patient.rolling_baseline_dbp} mmHg`} />
        <InfoCard
          label="Fistula created"
          value={patient.fistula_created_date ? `${formatDate(patient.fistula_created_date + 'T00:00:00Z')} (ready)` : '—'}
        />
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <nav className="flex gap-6">
          {['overview', 'comorbidities', 'history'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                'border-b-2 pb-3 text-sm font-medium capitalize transition-colors',
                tab === t
                  ? 'border-sky-600 text-sky-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              )}
            >
              {t === 'history' ? 'Session history' : t}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'overview' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-slate-500">Patient ID</dt>
              <dd className="font-medium text-slate-900">{patient.patient_id}</dd>
            </div>
            <div>
              <dt className="text-slate-500">HCV Status</dt>
              <dd><StatusBadge status={patient.hcv_status} /></dd>
            </div>
            <div>
              <dt className="text-slate-500">Total sessions</dt>
              <dd className="font-medium text-slate-900">{patient.session_count}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Last session</dt>
              <dd className="font-medium text-slate-900">{patient.last_session || '—'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Active</dt>
              <dd className="font-medium text-slate-900">{patient.is_active ? 'Yes' : 'No'}</dd>
            </div>
          </dl>
        </div>
      )}

      {tab === 'comorbidities' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
            <h3 className="text-sm font-semibold text-slate-800">Comorbidities</h3>
            {canEdit && (
              <button className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100">
                <Plus className="h-3.5 w-3.5" /> Add comorbidity
              </button>
            )}
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3">ICD-10</th>
                <th className="px-5 py-3">Condition</th>
                <th className="px-5 py-3">Diagnosed</th>
                <th className="px-5 py-3">Severity</th>
                {canEdit && <th className="px-5 py-3">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comorbidities.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-400">No comorbidities recorded</td>
                </tr>
              ) : (
                comorbidities.map((c) => (
                  <tr key={c.icd10_code}>
                    <td className="px-5 py-3 font-mono text-slate-700">{c.icd10_code}</td>
                    <td className="px-5 py-3 text-slate-800">{c.condition_name}</td>
                    <td className="px-5 py-3 text-slate-600">{c.diagnosed_date}</td>
                    <td className="px-5 py-3"><StatusBadge status={c.severity_class} size="sm" /></td>
                    {canEdit && (
                      <td className="px-5 py-3 text-xs">
                        <button className="text-sky-600 hover:underline mr-2">Edit</button>
                        <button className="text-red-600 hover:underline">Del</button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'history' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-3">
            <h3 className="text-sm font-semibold text-slate-800">Session history (last 5) — from dialysis_session</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Machine / Bay</th>
                <th className="px-5 py-3">Pre → Post kg</th>
                <th className="px-5 py-3">UF target</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-400">No previous sessions</td>
                </tr>
              ) : (
                history.map((h, i) => (
                  <tr key={i}>
                    <td className="px-5 py-3 text-slate-800">{h.date}</td>
                    <td className="px-5 py-3 text-slate-600">{h.machine}</td>
                    <td className="px-5 py-3 text-slate-600">{h.pre} → {h.post}</td>
                    <td className="px-5 py-3 text-slate-600">{h.uf.toLocaleString()} ml</td>
                    <td className="px-5 py-3"><StatusBadge status={h.status} size="sm" /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-slate-400 italic">
        Rules: only NEPHROLOGIST edits dry weight, baseline BP, HCV status, comorbidities; PK (patient, ICD-10) prevents duplicates.
      </p>
    </div>
  )
}

function InfoCard({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-slate-900">{value}</div>
    </div>
  )
}
