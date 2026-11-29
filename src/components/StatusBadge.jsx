import { cn } from '../lib/utils'

const STATUS_STYLES = {
  AVAILABLE: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-500/20',
  IN_USE: 'bg-blue-50 text-blue-700 border-blue-200 ring-blue-500/20',
  STERILIZING: 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-500/20',
  MAINTENANCE: 'bg-red-50 text-red-700 border-red-200 ring-red-500/20',
  SCHEDULED: 'bg-violet-50 text-violet-700 border-violet-200 ring-violet-500/20',
  ACTIVE: 'bg-blue-50 text-blue-700 border-blue-200 ring-blue-500/20',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-500/20',
  ABORTED: 'bg-red-50 text-red-700 border-red-200 ring-red-500/20',
  CANCELLED: 'bg-slate-50 text-slate-600 border-slate-200 ring-slate-500/20',
  NEGATIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  POSITIVE: 'bg-rose-50 text-rose-700 border-rose-200',
  UNKNOWN: 'bg-amber-50 text-amber-700 border-amber-200',
  MILD: 'bg-sky-50 text-sky-700 border-sky-200',
  MODERATE: 'bg-amber-50 text-amber-700 border-amber-200',
  SEVERE: 'bg-red-50 text-red-700 border-red-200',
}

const DOT_COLORS = {
  AVAILABLE: 'bg-emerald-500',
  IN_USE: 'bg-blue-500',
  STERILIZING: 'bg-amber-500',
  MAINTENANCE: 'bg-red-500',
  SCHEDULED: 'bg-violet-500',
  ACTIVE: 'bg-blue-500',
  COMPLETED: 'bg-emerald-500',
  ABORTED: 'bg-red-500',
  CANCELLED: 'bg-slate-400',
  NEGATIVE: 'bg-emerald-500',
  POSITIVE: 'bg-rose-500',
  UNKNOWN: 'bg-amber-500',
}

export default function StatusBadge({ status, size = 'md', showDot = true, className }) {
  const style = STATUS_STYLES[status] || 'bg-slate-50 text-slate-600 border-slate-200'
  const dot = DOT_COLORS[status] || 'bg-slate-400'
  const sizeCls = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-xs px-2.5 py-1'

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium ring-1 ring-inset',
        style,
        sizeCls,
        className
      )}
    >
      {showDot && <span className={cn('h-1.5 w-1.5 rounded-full', dot)} />}
      {status?.replace('_', ' ')}
    </span>
  )
}
