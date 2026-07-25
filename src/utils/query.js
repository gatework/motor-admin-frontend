export function compactQuery(query = {}) {
  return Object.entries(query).reduce((result, [key, value]) => {
    if (value === '' || value === null || value === undefined) return result
    if (Array.isArray(value) && value.length === 0) return result
    result[key] = value
    return result
  }, {})
}

export function mapSortOrder(order) {
  if (order === 'ascending') return 'asc'
  if (order === 'descending') return 'desc'
  return ''
}

export function omitPagination(params = {}) {
  const { page, pageSize, ...rest } = params
  return rest
}
