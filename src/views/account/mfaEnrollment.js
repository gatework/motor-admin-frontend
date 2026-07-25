export const VERIFICATION_CODE_INVALID = 20_011

export function normalizeEnrollmentTtl(expiresIn) {
  const seconds = Number(expiresIn)
  return Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
}

export function formatEnrollmentCountdown(seconds) {
  const remaining = Math.max(0, Number(seconds) || 0)
  const minutes = Math.floor(remaining / 60)
  const rest = remaining % 60
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

export function isInvalidEnrollmentError(error) {
  const code = error?.response?.data?.code ?? error?.code
  return Number(code) === VERIFICATION_CODE_INVALID
}
