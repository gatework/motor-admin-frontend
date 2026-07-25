import axios from 'axios'
import { ElMessage } from 'element-plus'

import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import {
  accessControlCoordinator,
  responseAccessRevision
} from '@/services/accessControlCoordinator'

const request = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
  withCredentials: true
})

let refreshPromise = null
export const accessControlRevision = responseAccessRevision

export function retryAfterSeconds(response) {
  const value = response?.headers?.['retry-after']
  if (value === undefined || value === null || value === '') return null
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

async function redirectToLogin() {
  await accessControlCoordinator.redirectToLogin()
}

async function refreshAccessControl(response = null, { force = false } = {}) {
  await accessControlCoordinator.observe(response, { force })
}

request.interceptors.request.use(async (config) => {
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
    refreshAccessControl(response).catch((error) => {
      console.error('[access-control] context refresh failed', error)
    })
    if (response.config.rawResponse) return response
    const payload = response.data
    if (!payload || payload.code === undefined) return payload
    if (payload.code !== 0) {
      const message = errorMessage(payload)
      ElMessage.error(message)
      return Promise.reject(payload)
    }
    return payload.data
  },
  async (error) => {
    const response = error.response
    const config = error.config || {}
    const auth = useAuthStore()

    if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
      return Promise.reject(error)
    }

    const challengedEndpointKey = response?.headers?.['x-security-grant-purpose']
    if (response?.status === 403 && challengedEndpointKey && !config.__securityGrantRetry) {
      config.__securityGrantRetry = true
      try {
        const { useSecurityGrant } = await import('@/composables/useSecurityGrant')
        config.headers ||= {}
        config.headers['X-Security-Grant'] =
          await useSecurityGrant().requestGrant(challengedEndpointKey)
        return request(config)
      } catch {
        return Promise.reject(error)
      }
    }

    if (
      response?.status === 401 &&
      auth.accessToken &&
      !config.__isRetry &&
      !config.skipAuthRefresh
    ) {
      config.__isRetry = true
      try {
        refreshPromise ||= auth.refreshAccessToken().finally(() => {
          refreshPromise = null
        })
        await refreshPromise
        config.headers ||= {}
        config.headers.Authorization = `Bearer ${auth.accessToken}`
        return request(config)
      } catch {
        await redirectToLogin()
        return Promise.reject(error)
      }
    }

    if (response?.status === 401) {
      await redirectToLogin()
    } else if (response?.status === 403) {
      await refreshAccessControl(response).catch((refreshError) => {
        console.error('[access-control] forbidden refresh failed', refreshError)
      })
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
