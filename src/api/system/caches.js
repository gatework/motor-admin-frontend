import request from '@/utils/request'

export function getCacheOverview() {
  return request.get('/system/caches')
}

export function clearCacheGroup(key) {
  return request.delete(`/system/caches/${encodeURIComponent(key)}`)
}
