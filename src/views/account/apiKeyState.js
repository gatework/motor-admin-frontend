const STATUS_META = Object.freeze({
  active: { label: '生效中', tagType: 'success' },
  frozen: { label: '已冻结', tagType: 'warning' },
  expired: { label: '已过期', tagType: 'info' },
  revoked: { label: '已撤销', tagType: 'danger' }
})

const TERMINAL_STATUSES = new Set(['expired', 'revoked'])

export function apiKeyStatusMeta(status) {
  return STATUS_META[status] || { label: status || '未知', tagType: 'info' }
}

export function canFreezeApiKey(item) {
  return item?.status === 'active'
}

export function canUnfreezeApiKey(item) {
  return item?.status === 'frozen'
}

export function canRotateApiKey(item) {
  return ['active', 'frozen'].includes(item?.status)
}

export function canRevokeApiKey(item) {
  return Boolean(item?.status) && !TERMINAL_STATUSES.has(item.status)
}
