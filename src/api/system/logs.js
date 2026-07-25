import request from '@/utils/request'

export function listLoginLogs(params, options = {}) {
  return request.get('/system/login_logs', { ...options, params })
}

export function getLoginLog(id) {
  return request.get(`/system/login_logs/${id}`)
}

export function getLoginLogTrend(params, options = {}) {
  return request.get('/system/login_logs/trend', { ...options, params })
}
