export const DATA_SCOPE_OPTIONS = Object.freeze([
  { label: '全部数据', value: 'all' },
  { label: '仅本人', value: 'self' },
  { label: '当前部门', value: 'current_department' },
  { label: '当前部门及下级', value: 'department_tree' },
  { label: '自定义部门', value: 'custom_departments' }
])

export function labelForDataScope(value) {
  return DATA_SCOPE_OPTIONS.find((item) => item.value === value)?.label || value || '-'
}

export function permissionIdsWithAncestors(permissionIds = [], nodes = []) {
  const selected = new Set(permissionIds.map(String))

  function visit(node, ancestors = []) {
    if (selected.has(String(node.id))) {
      ancestors.forEach((ancestor) => selected.add(String(ancestor.id)))
    }
    ;(node.children || []).forEach((child) => visit(child, [...ancestors, node]))
  }

  nodes.forEach((node) => visit(node))
  const idByString = new Map()
  const collect = (items = []) =>
    items.forEach((item) => {
      idByString.set(String(item.id), item.id)
      collect(item.children || [])
    })
  collect(nodes)
  return [...selected].map((id) => idByString.get(id) ?? id)
}

export function normalizedIds(ids = []) {
  return [...ids].sort((left, right) =>
    String(left).localeCompare(String(right), undefined, { numeric: true })
  )
}

export function mergeVisiblePermissionSelection(currentIds = [], checkedIds = [], visibleIds = []) {
  const visible = new Set(visibleIds.map(String))
  return normalizedIds([...currentIds.filter((id) => !visible.has(String(id))), ...checkedIds])
}
