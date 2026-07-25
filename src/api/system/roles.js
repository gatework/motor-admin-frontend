import request from '@/utils/request'

export function listRoles(params, options = {}) {
  return request.get('/system/roles', { ...options, params })
}

export function getRole(id) {
  return request.get(`/system/roles/${id}`)
}

export function createRole(data) {
  return request.post('/system/roles', data)
}

export function updateRole(id, data) {
  return request.patch(`/system/roles/${id}`, data)
}

export function deleteRole(id) {
  return request.delete(`/system/roles/${id}`)
}

export function updateRoleStatus(id, status) {
  return request.patch(`/system/roles/${id}/status`, { status })
}

export function assignRolePermissions(id, permissionIds) {
  const payload = Array.isArray(permissionIds) ? { permissionIds } : permissionIds
  return request.put(`/system/roles/${id}/permissions`, payload)
}

export function getRolePermissionOptions(id) {
  return request.get(`/system/roles/${id}/permission_options`)
}

export function updateRoleDataScope(id, dataScope, departmentIds = []) {
  return request.put(`/system/roles/${id}/data_scope`, {
    dataScope,
    departmentIds
  })
}

export function getRoleDataScopeOptions(id) {
  return request.get(`/system/roles/${id}/data_scope_options`)
}
