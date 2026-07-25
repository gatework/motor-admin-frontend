import request from '@/utils/request'

export function getSummary(options = {}) {
  return request.get('/dashboard/summary', options)
}

export function getLoginTrend(params, options = {}) {
  return request.get('/dashboard/login_trend', { ...options, params })
}

export function getOperationTrend(params, options = {}) {
  return request.get('/dashboard/operation_trend', { ...options, params })
}

export function getSystemStatus(options = {}) {
  return request.get('/dashboard/system_status', options)
}
