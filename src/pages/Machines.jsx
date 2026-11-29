import { useState } from 'react'
import { MACHINES } from '../data/mock'
import StatusBadge from '../components/StatusBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import { useAuth } from '../lib/auth'
import { cn } from '../lib/utils'

export default function Machines() {
  const { hasRole } = useAuth()
  const [machines, setMachines] = useState(MACHINES)
  const [confirm, setConfirm] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleAction = async () => {
    if (!confirm) return
    setLoading(true)
    await new Promise((r) => setTimeout(r, 500))
    setMachines((prev) =>
      prev.map((m) => {
        if (m.machine_id !== confirm.id) return m
        if (confirm.action === 'sterilize') {
          return { ...m, operational_status: 'AVAILABLE', status_changed_at: new Date().toISOString(), cooldown_min: undefined }
        }
        if (confirm.action === 'maintenance-on') {
          return { ...m, operational_status: 'MAINTENANCE', note: 'Manual maintenance' }
        }
        if (confirm.action === 'maintenance-off') {
          return { ...m, operational_status: 'AVAILABLE', note: undefined }
        }
        return m
      })
    )
    setLoading(false)
    setConfirm(null)
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-slate-900">Machines</h1>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Bay</th>
                <th className="px-4 py-3">Serial</th>
                <th className="px-4 py-3">Model</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Hours</th>
                <th className="px-4 py-3">Isolation</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {machines.map((m) => {
                const hoursLeft = Math.max(0, Math.round(m.maintenance_limit_hours - m.total_operating_hours))
                return (
                  <tr key={m.machine_id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {m.bay_number}
                      {m.is_isolation_unit && (
                        <span className="ml-1 text-[10px] font-bold text-rose-600">HCV</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">{m.serial_number}</td>
                    <td className="px-4 py-3 text-slate-600">{m.model_name}</td>
                    <td className="px-4 py-3"><StatusBadge status={m.operational_status} size="sm" /></td>
                    <td className="px-4 py-3 text-slate-600">
                      {m.total_operating_hours.toLocaleString()} / {m.maintenance_limit_hours}
                      <span className="ml-1 text-xs text-slate-400">({hoursLeft} left)</span>
                    </td>
                    <td className="px-4 py-3">{m.is_isolation_unit ? 'Yes' : '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {m.operational_status === 'STERILIZING' && hasRole('NURSE', 'ADMIN') && (
                          <button
                            onClick={() => setConfirm({ id: m.machine_id, action: 'sterilize', label: m.serial_number })}
                            className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            Sterilization complete
                          </button>
                        )}
                        {m.operational_status !== 'IN_USE' && hasRole('ADMIN') && (
                          m.operational_status === 'MAINTENANCE' ? (
                            <button
                              onClick={() => setConfirm({ id: m.machine_id, action: 'maintenance-off', label: m.serial_number })}
                              className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                            >
                              End maintenance
                            </button>
                          ) : (
                            <button
                              onClick={() => setConfirm({ id: m.machine_id, action: 'maintenance-on', label: m.serial_number })}
                              className="rounded-lg bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              Set maintenance
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={!!confirm}
        title="Confirm machine action"
        message={
          confirm?.action === 'sterilize'
            ? `Mark ${confirm?.label} sterilization complete and return to AVAILABLE?`
            : confirm?.action === 'maintenance-on'
            ? `Put ${confirm?.label} into MAINTENANCE?`
            : `Return ${confirm?.label} to AVAILABLE?`
        }
        confirmLabel="Confirm"
        onConfirm={handleAction}
        onCancel={() => setConfirm(null)}
        loading={loading}
      />
    </div>
  )
}
