export function userRoleSelectionError(status, roleIds = [], canAssignRoles = true) {
  if (status !== 'enabled') return ''
  if (!canAssignRoles) return '当前角色无权分配角色，启用用户无法直接创建'
  if (!Array.isArray(roleIds) || roleIds.length === 0) return '启用用户必须至少分配一个角色'
  return ''
}
