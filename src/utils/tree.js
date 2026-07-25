export function walkTree(nodes = [], callback, parent = null) {
  nodes.forEach((node) => {
    callback(node, parent)
    if (node.children?.length) {
      walkTree(node.children, callback, node)
    }
  })
}

export function flattenTree(nodes = []) {
  const result = []
  walkTree(nodes, (node) => result.push(node))
  return result
}

export function filterMenuNodes(nodes = []) {
  return nodes
    .filter((node) => node.type !== 'endpoint' && !node.meta?.hideInMenu)
    .map((node) => ({
      ...node,
      children: filterMenuNodes(node.children || [])
    }))
}

export function nodeNavigationPath(node) {
  if (!node || node.type === 'endpoint') return ''
  if (node.type === 'iframe') {
    return !node.key ? '' : `/external/iframe/${encodeURIComponent(String(node.key))}`
  }
  return node.path || ''
}

export function flattenNavigationEntries(nodes = [], parents = []) {
  return nodes.flatMap((node) => {
    if (node.type === 'endpoint' || node.meta?.hideInMenu) return []

    const title = node.meta?.title || node.name || node.path || ''
    const pathTitles = [...parents, title].filter(Boolean)
    const path = nodeNavigationPath(node)
    const isNavigable = ['page', 'link', 'iframe'].includes(node.type) && path
    return [
      ...(isNavigable
        ? [
            {
              key: node.key,
              type: node.type,
              title: pathTitles.join(' / '),
              path,
              displayPath: node.path || path
            }
          ]
        : []),
      ...flattenNavigationEntries(node.children || [], pathTitles)
    ]
  })
}

export function mapTree(nodes = [], mapper) {
  return nodes.map((node) => {
    const mapped = mapper(node)
    return {
      ...mapped,
      children: node.children?.length ? mapTree(node.children, mapper) : []
    }
  })
}

export function findNodePath(nodes = [], predicate, parents = []) {
  for (const node of nodes) {
    const next = [...parents, node]
    if (predicate(node)) return next
    const childPath = findNodePath(node.children || [], predicate, next)
    if (childPath.length) return childPath
  }
  return []
}
