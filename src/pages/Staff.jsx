import { STAFF } from '../data/mock'
import StatusBadge from '../components/StatusBadge'

export default function Staff() {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Staff</h1>
        <button className="rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700">
          + Add staff
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="px-5 py-3">ID</th>
              <th className="px-5 py-3">Full name</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">License</th>
              <th className="px-5 py-3">Shift</th>
              <th className="px-5 py-3">Active</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {STAFF.map((s) => (
              <tr key={s.staff_id} className="hover:bg-slate-50/80">
                <td className="px-5 py-3 text-slate-500">{s.staff_id}</td>
                <td className="px-5 py-3 font-medium text-slate-900">{s.full_name}</td>
                <td className="px-5 py-3">
                  <span
                    className={
                      s.clinical_role === 'NURSE'
                        ? 'text-emerald-700'
                        : s.clinical_role === 'NEPHROLOGIST'
                        ? 'text-violet-700'
                        : 'text-amber-700'
                    }
                  >
                    {s.clinical_role}
                  </span>
                </td>
                <td className="px-5 py-3 font-mono text-slate-600">{s.license_no}</td>
                <td className="px-5 py-3 text-slate-600">{s.shift_group}</td>
                <td className="px-5 py-3">
                  {s.is_active ? (
                    <span className="text-emerald-600 font-medium">Yes</span>
                  ) : (
                    <span className="text-slate-400">No</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
