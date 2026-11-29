import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, AlertTriangle } from 'lucide-react'
import { SESSIONS, PATIENTS, MACHINES } from '../data/mock'
import ConfirmDialog from '../components/ConfirmDialog'
import { cn } from '../lib/utils'

const STEPS = ['Pre-session assessment', 'Pre-weight & UF', 'Confirm & start']

export default function StartSession() {
  const { id } = useParams()
  const navigate = useNavigate()
  const session = SESSIONS.find((s) => s.session_id === Number(id)) || {
    session_id: Number(id),
    patient_id: 103,
    patient_name: 'Shuvo Das',
    bay_number: 8,
    session_status: 'SCHEDULED',
  }
  const patient = PATIENTS.find((p) => p.patient_id === session.patient_id) || PATIENTS[2]
  const dry = patient.dry_weight_kg

  const [step, setStep] = useState(0)
  const [assessment, setAssessment] = useState({
    jaundice_reported: false,
    tests_reviewed: true,
    creatinine_mg_dl: 8.4,
    can_walk: true,
    leg_edema: 'Mild',
    can_eat: true,
    breathing_difficulty: false,
  })
  const [preWeight, setPreWeight] = useState(74.1)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)

  const targetUf = Math.max(0, Math.round((preWeight - dry) * 1000))
  const gainPct = dry > 0 ? ((preWeight - dry) / dry) * 100 : 0
  const hardStop = gainPct > 15 || patient.hcv_status === 'UNKNOWN'
  const softWarn = gainPct > 5 && gainPct <= 15

  const doStart = async () => {
    setSubmitting(true)
    await new Promise((r) => setTimeout(r, 800))
    setSubmitting(false)
    setConfirmOpen(false)
    setResult({ warnings: softWarn ? ['Weight gain above 5% of dry weight'] : [] })
  }

  if (result) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <div className="text-2xl font-bold text-emerald-800">Session started</div>
        <p className="mt-2 text-emerald-700">
          Session #{session.session_id} is now ACTIVE. Machine moved to IN_USE.
        </p>
        {result.warnings.length > 0 && (
          <div className="mt-4 rounded-lg bg-amber-100 px-4 py-2 text-sm text-amber-800">
            {result.warnings.join(' · ')}
          </div>
        )}
        <button
          onClick={() => navigate(`/sessions/${session.session_id}`)}
          className="mt-6 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          View session
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link to="/dashboard" className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-sky-600">
          <ArrowLeft className="h-4 w-4" /> Dashboard
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">
          Start session #{session.session_id} — {session.patient_name} — Bay {session.bay_number}
        </h1>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-2 flex-1">
            <div
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                i < step && 'bg-sky-600 text-white',
                i === step && 'bg-sky-600 text-white ring-4 ring-sky-100',
                i > step && 'bg-slate-200 text-slate-500'
              )}
            >
              {i + 1}
            </div>
            <span className={cn('text-sm font-medium hidden sm:inline', i === step ? 'text-sky-700' : 'text-slate-500')}>
              {label}
            </span>
            {i < STEPS.length - 1 && <div className="h-0.5 flex-1 bg-slate-200" />}
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-800">Pre-dialysis checklist (nurse asks the patient)</h2>
              <CheckRow
                label="Infection screening: jaundice reported?"
                value={assessment.jaundice_reported}
                onChange={(v) => setAssessment((a) => ({ ...a, jaundice_reported: v }))}
                yesNo
              />
              <CheckRow
                label="Recent test results reviewed (HCV, HBV)?"
                value={assessment.tests_reviewed}
                onChange={(v) => setAssessment((a) => ({ ...a, tests_reviewed: v }))}
                yesNo
              />
              <div>
                <label className="text-sm text-slate-700">Creatinine level (mg/dL)</label>
                <input
                  type="number"
                  step="0.1"
                  value={assessment.creatinine_mg_dl}
                  onChange={(e) => setAssessment((a) => ({ ...a, creatinine_mg_dl: Number(e.target.value) }))}
                  className="mt-1 w-32 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
              <CheckRow
                label="Can the patient walk?"
                value={assessment.can_walk}
                onChange={(v) => setAssessment((a) => ({ ...a, can_walk: v }))}
                yesNo
              />
              <div>
                <label className="text-sm text-slate-700">Swelling (fluid) in legs?</label>
                <select
                  value={assessment.leg_edema}
                  onChange={(e) => setAssessment((a) => ({ ...a, leg_edema: e.target.value }))}
                  className="mt-1 block rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <option>None</option>
                  <option>Mild</option>
                  <option>Moderate</option>
                  <option>Severe</option>
                </select>
              </div>
              <CheckRow
                label="Can the patient eat?"
                value={assessment.can_eat}
                onChange={(v) => setAssessment((a) => ({ ...a, can_eat: v }))}
                yesNo
              />
              <CheckRow
                label="Breathing difficulty (short of breath)?"
                value={assessment.breathing_difficulty}
                onChange={(v) => setAssessment((a) => ({ ...a, breathing_difficulty: v }))}
                yesNo
              />
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <h2 className="text-sm font-semibold text-slate-800">Pre-weight & target UF</h2>
              <div>
                <label className="text-sm font-medium text-slate-700">PRE-WEIGHT (kg) *</label>
                <div className="mt-1 flex items-center gap-3">
                  <input
                    type="number"
                    step="0.1"
                    value={preWeight}
                    onChange={(e) => setPreWeight(Number(e.target.value))}
                    className="w-36 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-lg font-semibold focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                  <span className="text-sm text-slate-500">Dry: {dry} kg</span>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <div className="text-xs font-medium text-slate-500 uppercase">Target UF (computed by DB)</div>
                <div className="mt-1 text-2xl font-bold text-slate-900">
                  {targetUf.toLocaleString()} ml
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  (pre − dry) × 1000 = ({preWeight} − {dry}) × 1000
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-800">Confirm & start</h2>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-slate-500">Patient</dt><dd className="font-medium">{patient.full_name}</dd></div>
                <div><dt className="text-slate-500">Bay</dt><dd className="font-medium">{session.bay_number}</dd></div>
                <div><dt className="text-slate-500">Pre-weight</dt><dd className="font-medium">{preWeight} kg</dd></div>
                <div><dt className="text-slate-500">Target UF</dt><dd className="font-medium">{targetUf.toLocaleString()} ml</dd></div>
                <div><dt className="text-slate-500">HCV</dt><dd className="font-medium">{patient.hcv_status}</dd></div>
                <div><dt className="text-slate-500">Assessment</dt><dd className="font-medium">Completed</dd></div>
              </dl>
            </div>
          )}

          <div className="mt-6 flex justify-between">
            <button
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            {step < 2 ? (
              <button
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
              >
                Next <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                onClick={() => setConfirmOpen(true)}
                disabled={hardStop}
                className="rounded-lg bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-40"
              >
                Start dialysis
              </button>
            )}
          </div>
        </div>

        {/* Safety panel */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-800 mb-3">Step 2 preview</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">PRE-WEIGHT</span>
                <span className="font-semibold">{preWeight} kg</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Dry weight</span>
                <span>{dry} kg</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2">
                <span className="text-slate-500">Target UF</span>
                <span className="font-bold text-sky-700">{targetUf.toLocaleString()} ml</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <h3 className="text-sm font-semibold text-amber-900 mb-2 flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4" /> Safety messages
            </h3>
            <ul className="space-y-1.5 text-sm text-amber-800">
              {softWarn && <li>• Warning if gain &gt; 5% of dry weight ({gainPct.toFixed(1)}%)</li>}
              {gainPct > 15 && <li className="font-semibold text-red-700">• Hard stop if gain &gt; 15% (RN005)</li>}
              <li>• Hard stop: machine not AVAILABLE</li>
              {patient.hcv_status === 'UNKNOWN' && (
                <li className="font-semibold text-red-700">• Hard stop: HCV status UNKNOWN (RN008)</li>
              )}
              {!softWarn && gainPct <= 5 && patient.hcv_status !== 'UNKNOWN' && (
                <li className="text-emerald-700">• All checks passed</li>
              )}
            </ul>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-400 italic">
        POST /sessions/{id}/start → initiate_dialysis_session(). Confirm dialog; button disabled while request is in flight (no double start).
      </p>

      <ConfirmDialog
        open={confirmOpen}
        title="Start dialysis?"
        message={`Start session for ${patient.full_name} on Bay ${session.bay_number}? Pre-weight ${preWeight} kg → target UF ${targetUf.toLocaleString()} ml.`}
        confirmLabel="Start dialysis"
        onConfirm={doStart}
        onCancel={() => setConfirmOpen(false)}
        loading={submitting}
      />
    </div>
  )
}

function CheckRow({ label, value, onChange, yesNo }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-slate-700">{label}</span>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onChange(true)}
          className={cn(
            'rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors',
            value === true ? 'bg-emerald-100 border-emerald-300 text-emerald-800' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          )}
        >
          Yes
        </button>
        <button
          type="button"
          onClick={() => onChange(false)}
          className={cn(
            'rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors',
            value === false ? 'bg-slate-200 border-slate-300 text-slate-800' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          )}
        >
          No
        </button>
      </div>
    </div>
  )
}
