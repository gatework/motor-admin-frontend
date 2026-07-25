import request from '@/utils/request'

export function listDepartments(params, options = {}) {
  return request.get('/system/departments', { ...options, params })
}

export function getDepartment(id) {
  return request.get(`/system/departments/${id}`)
}

export function createDepartment(data) {
  return request.post('/system/departments', data)
}

export function updateDepartment(id, data) {
  return request.patch(`/system/departments/${id}`, data)
}

export function deleteDepartment(id) {
  return request.delete(`/system/departments/${id}`)
}

export function updateDepartmentStatus(id, status) {
  return request.patch(`/system/departments/${id}/status`, { status })
}
