import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceStrict, parseISO } from 'date-fns'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function formatTime(iso) {
  if (!iso) return '—'
  try {
    return format(parseISO(iso), 'HH:mm')
  } catch {
    return iso
  }
}

export function formatDate(iso) {
  if (!iso) return '—'
  try {
    return format(parseISO(iso), 'dd MMM yyyy')
  } catch {
    return iso
  }
}

export function formatDateTime(iso) {
  if (!iso) return '—'
  try {
    return format(parseISO(iso), 'dd MMM yyyy HH:mm')
  } catch {
    return iso
  }
}

export function formatDuration(minutes) {
  if (!minutes) return '—'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} min`
  if (m === 0) return `${h} h`
  return `${h} h ${m} min`
}

export const ERROR_MESSAGES = {
  RN001: 'This machine cannot be used right now.',
  RN002: 'Someone else is starting on this machine. Refresh.',
  RN003: 'Patient already has a session at this time.',
  RN004: 'HCV-positive patients need the isolation unit (and only they may use it).',
  RN005: 'Check the pre-weight — value looks wrong.',
  RN006: 'This action is not allowed in the current status.',
  RN007: 'Select a NURSE as attending and a NEPHROLOGIST as supervisor.',
  RN008: 'A nephrologist must record HCV screening first.',
  RN009: 'Complete the pre-dialysis checklist.',
  default: 'Something went wrong. Please try again.',
}

export function getErrorMessage(code) {
  return ERROR_MESSAGES[code] || ERROR_MESSAGES.default
}
