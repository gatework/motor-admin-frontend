import dayjs from 'dayjs'

export function formatDateTime(value, fallback = '-') {
  if (!value) return fallback
  const parsed = dayjs(value)
  return parsed.isValid() ? parsed.format('YYYY-MM-DD HH:mm:ss') : fallback
}

export function formatDate(value, fallback = '-') {
  if (!value) return fallback
  const parsed = dayjs(value)
  return parsed.isValid() ? parsed.format('YYYY-MM-DD') : fallback
}

export function statusTagType(status) {
  const map = {
    enabled: 'success',
    disabled: 'info',
    locked: 'danger',
    success: 'success',
    failure: 'danger',
    failed: 'danger',
    pending: 'warning',
    processing: 'warning',
    sent: 'success'
  }
  return map[status] || 'info'
}

export function booleanText(value) {
  return value ? '是' : '否'
}

export function toDisplayText(value, fallback = '-') {
  if (value === null || value === undefined || value === '') return fallback
  if (typeof value === 'boolean') return booleanText(value)
  if (Array.isArray(value)) return value.length ? value.join('，') : fallback
  return String(value)
}
