import { useState, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PATIENTS, STAFF, MACHINES, getRecommendedDuration } from '../data/mock'
import { useAuth } from '../lib/auth'
import ConfirmDialog from '../components/ConfirmDialog'
import { cn } from '../lib/utils'

export default function ScheduleSession() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preselect = searchParams.get('patient')

  const [patientId, setPatientId] = useState(preselect || '')
  const [date, setDate] = useState('2026-11-29')
  const [time, setTime] = useState('08:00')
  const [duration, setDuration] = useState('')
  const [nurseId, setNurseId] = useState(user?.clinical_role === 'NURSE' ? String(user.staff_id) : '')
  const [doctorId, setDoctorId] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(null)

  const patient = PATIENTS.find((p) => p.patient_id === Number(patientId))
  const recommended = patient ? getRecommendedDuration(patient.session_count) : 240
  const effectiveDuration = duration || recommended

  const nurses = STAFF.filter((s) => s.clinical_role === 'NURSE' && s.is_active)
  const doctors = STAFF.filter((s) => s.clinical_role === 'NEPHROLOGIST' && s.is_active)

  const recommendedMachine = useMemo(() => {
    if (!patient) return null
    const needIsolation = patient.hcv_status === 'POSITIVE'
    const candidates = MACHINES.filter(
      (m) =>
        m.operational_status === 'AVAILABLE' &&
        m.is_isolation_unit === needIsolation
    )
    if (candidates.length === 0) return null
    return candidates.sort(
      (a, b) =>
        (b.maintenance_limit_hours - b.total_operating_hours) -
        (a.maintenance_limit_hours - a.total_operating_hours)
    )[0]
  }, [patient])

  const warnings = []
  if (patient) {
    if (patient.fistula_created_date) {
      warnings.push(`Fistula created ${patient.fistula_created_date}: access ready`)
    }
    warnings.push(`Patient has ${patient.session_count} completed sessions`)
    if (patient.hcv_status === 'POSITIVE') {
      warnings.push('HCV+: only the isolation unit is offered')
    }
    if (patient.hcv_status === 'UNKNOWN') {
      warnings.push('HCV status UNKNOWN — start will be blocked until screening is recorded')
    }
  }

  const handleSubmit = () => {
    if (!patientId || !date || !time || !nurseId || !doctorId) return
    setConfirmOpen(true)
  }

  const doSchedule = async () => {
    setSubmitting(true)
    await new Promise((r) => setTimeout(r, 600))
    setSubmitting(false)
    setConfirmOpen(false)
    setSuccess({ id: 210 + Math.floor(Math.random() * 20), patient: patient?.full_name })
  }

  if (success) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <div className="text-2xl font-bold text-emerald-800">Session scheduled</div>
        <p className="mt-2 text-emerald-700">
          Session #{success.id} for {success.patient} has been created.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Go to Dashboard
          </button>
          <button
            onClick={() => { setSuccess(null); setPatientId('') }}
            className="rounded-xl border border-emerald-300 bg-white px-5 py-2.5 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
          >
            Schedule another
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Schedule dialysis session</h1>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Form */}
        <div className="lg:col-span-3 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <Field label="PATIENT *" required>
            <select
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            >
              <option value="">Select patient…</option>
              {PATIENTS.filter((p) => p.is_active).map((p) => (
                <option key={p.patient_id} value={p.patient_id}>
                  {p.patient_id} — {p.full_name} {p.hcv_status === 'POSITIVE' ? '(HCV+)' : p.hcv_status === 'UNKNOWN' ? '(HCV ?)' : ''}
                </option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="DATE *">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </Field>
            <Field label="START TIME *">
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </Field>
          </div>

          <Field label="PLANNED DURATION (min)">
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={60}
                max={480}
                value={duration || recommended}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
              <span className="text-xs text-slate-500">
                Auto: {recommended === 120 ? '2 h (1st session)' : recommended === 180 ? '3 h (2nd session)' : '4 h (3rd+ session)'}
              </span>
            </div>
          </Field>

          <Field label="ATTENDING NURSE *">
            <select
              value={nurseId}
              onChange={(e) => setNurseId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            >
              <option value="">Select nurse…</option>
              {nurses.map((n) => (
                <option key={n.staff_id} value={n.staff_id}>
                  {n.full_name} (NURSE)
                </option>
              ))}
            </select>
          </Field>

          <Field label="SUPERVISING DOCTOR *">
            <select
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            >
              <option value="">Select nephrologist…</option>
              {doctors.map((d) => (
                <option key={d.staff_id} value={d.staff_id}>
                  {d.full_name} (NEPHROLOGIST)
                </option>
              ))}
            </select>
          </Field>

          <div className="flex gap-3 pt-2">
            <button
              onClick={handleSubmit}
              disabled={!patientId || !nurseId || !doctorId}
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 disabled:opacity-40"
            >
              Schedule session
            </button>
            <button
              onClick={() => navigate(-1)}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </div>

        {/* Recommendation panel */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-800 mb-1">Machine recommendation</h3>
            <p className="text-xs text-slate-400 mb-3 font-mono">get_optimal_available_machine(bay_pref, isolation)</p>

            {recommendedMachine ? (
              <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50 p-4">
                <div className="font-semibold text-emerald-900">
                  Bay {recommendedMachine.bay_number} — {recommendedMachine.serial_number}
                  {recommendedMachine.is_isolation_unit && (
                    <span className="ml-1 text-xs font-bold text-rose-600">[HCV isolation unit]</span>
                  )}
                </div>
                <div className="mt-1 text-sm text-emerald-700">
                  AVAILABLE · {Math.round(recommendedMachine.maintenance_limit_hours - recommendedMachine.total_operating_hours)} h before maintenance
                </div>
              </div>
            ) : patient ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                No suitable machine available right now
                {patient.hcv_status === 'POSITIVE' && ' (HCV unit only)'}
              </div>
            ) : (
              <div className="text-sm text-slate-400">Select a patient to see recommendations</div>
            )}
          </div>

          {warnings.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5">
              <h3 className="text-sm font-semibold text-amber-900 mb-2">Warnings (non-blocking)</h3>
              <ul className="space-y-1.5 text-sm text-amber-800">
                {warnings.map((w, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-amber-500">•</span> {w}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-400 italic">
        POST /sessions → schedule_session(): rejects overlap (RN003), wrong roles (RN007), MAINTENANCE/STERILIZING machine (RN001).
      </p>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm schedule"
        message={`Schedule a ${effectiveDuration}-minute session for ${patient?.full_name} on ${date} at ${time}?`}
        confirmLabel="Schedule"
        onConfirm={doSchedule}
        onCancel={() => setConfirmOpen(false)}
        loading={submitting}
      />
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</label>
      {children}
    </div>
  )
}
