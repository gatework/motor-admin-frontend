import request from '@/utils/request'

export function listLogs(params, options = {}) {
  return request.get('/system/logs', { ...options, params })
}

export function getLog(id) {
  return request.get(`/system/logs/${id}`)
}
