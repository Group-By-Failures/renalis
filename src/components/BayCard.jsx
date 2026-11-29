import { cn } from '../lib/utils'
import StatusBadge from './StatusBadge'

const BORDER = {
  AVAILABLE: 'border-emerald-200 bg-emerald-50/40 hover:border-emerald-300',
  IN_USE: 'border-blue-200 bg-blue-50/40 hover:border-blue-300',
  STERILIZING: 'border-amber-200 bg-amber-50/40 hover:border-amber-300',
  MAINTENANCE: 'border-red-200 bg-red-50/40 hover:border-red-300',
}

export default function BayCard({ machine }) {
  const hoursLeft = Math.max(0, Math.round(machine.maintenance_limit_hours - machine.total_operating_hours))

  return (
    <div
      className={cn(
        'rounded-xl border-2 p-4 transition-all shadow-sm',
        BORDER[machine.operational_status] || 'border-slate-200 bg-white'
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
            Bay {machine.bay_number}
            {machine.is_isolation_unit && (
              <span className="ml-1.5 inline-flex items-center rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                HCV
              </span>
            )}
          </div>
          <div className="mt-0.5 text-sm font-semibold text-slate-900">{machine.serial_number}</div>
        </div>
        <StatusBadge status={machine.operational_status} size="sm" />
      </div>

      {machine.operational_status === 'IN_USE' && (
        <div className="space-y-1">
          <div className="text-sm font-medium text-slate-800">{machine.patient_name}</div>
          <div className="text-xs text-slate-500">{machine.elapsed} elapsed</div>
        </div>
      )}

      {machine.operational_status === 'AVAILABLE' && (
        <div className="text-xs text-slate-600">
          Ready · {hoursLeft.toLocaleString()} h left
        </div>
      )}

      {machine.operational_status === 'STERILIZING' && (
        <div className="text-xs text-amber-700 font-medium">
          Cooldown {machine.cooldown_min ?? 10} min
        </div>
      )}

      {machine.operational_status === 'MAINTENANCE' && (
        <div className="text-xs text-red-600 font-medium">
          {machine.note || 'Under maintenance'}
        </div>
      )}
    </div>
  )
}
