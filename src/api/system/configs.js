import request from '@/utils/request'

export function listConfigs() {
  return request.get('/system/configs')
}

export function getConfig(key) {
  return request.get(`/system/configs/${encodeURIComponent(key)}`)
}

export function upsertConfig(key, value, revision) {
  return request.put('/system/configs/upsert', { key, value, revision })
}
