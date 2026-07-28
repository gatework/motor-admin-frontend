import axios from 'axios'
import { ElMessage } from 'element-plus'

import { observeAuthorizationRevision } from '@/services/authorizationSync'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'

const request = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
  withCredentials: true
})

export function retryAfterSeconds(response) {
  const value = response?.headers?.['retry-after']
  const seconds = Number(value)
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : null
}

export function apiErrorMetadata(error) {
  const payload = error?.response?.data || (error?.code !== undefined ? error : null) || {}
  return {
    code: payload.code,
    message: payload.message,
    traceId: payload.traceId,
    errors: payload.data?.errors || null,
    retryAfter: retryAfterSeconds(error?.response)
  }
}

export function errorMessage(payload, fallback = '请求失败', retryAfter = null) {
  if (!payload) return fallback
  const trace = payload.traceId ? `（traceId: ${payload.traceId}）` : ''
  const retry = retryAfter ? `，请在 ${retryAfter} 秒后重试` : ''
  return `${payload.message || fallback}${retry}${trace}`
}

request.interceptors.request.use((config) => {
  const auth = useAuthStore()
  config.headers ||= {}
  if (auth.accessToken && !config.skipAuthorization) {
    config.headers.Authorization = `Bearer ${auth.accessToken}`
  }
  config.headers['Accept-Language'] = useSettingsStore().locale || 'zh-CN'
  return config
})

request.interceptors.response.use(
  (response) => {
    const authorization = response.headers?.authorization
    if (authorization?.startsWith('Bearer ')) {
      useAuthStore().setAccessToken(authorization.slice(7))
    }
    if (!response.config.url?.endsWith('/auth/context')) {
      observeAuthorizationRevision(response.headers?.['x-authorization-revision'])
    }
    if (response.config.rawResponse) return response

    const payload = response.data
    if (!payload || payload.code === undefined) return payload
    if (payload.code !== 0) return Promise.reject(payload)
    return payload.data
  },
  async (error) => {
    const response = error.response
    if (axios.isCancel(error) || error.code === 'ERR_CANCELED') return Promise.reject(error)

    if (response?.status === 401) {
      useAuthStore().clearAuth()
      if (window.location.pathname !== '/login') {
        const redirect = `${window.location.pathname}${window.location.search}${window.location.hash}`
        window.location.assign(
          `/login?reason=session_ended&redirect=${encodeURIComponent(redirect)}`
        )
      }
    } else if (response?.status === 403) {
      ElMessage.error(errorMessage(response.data, '没有权限执行该操作'))
    } else if (response?.status === 429) {
      ElMessage.error(errorMessage(response.data, '请求过于频繁', retryAfterSeconds(response)))
    } else if (response?.data) {
      ElMessage.error(errorMessage(response.data))
    } else {
      ElMessage.error('网络异常，请检查服务连接')
    }

    Object.assign(error, { api: apiErrorMetadata(error) })
    return Promise.reject(error)
  }
)

export default request
