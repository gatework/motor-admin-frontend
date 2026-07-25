import request from '@/utils/request'

function resourceApi(path) {
  return {
    list: (params, options = {}) => request.get(path, { ...options, params }),
    get: (id, options = {}) => request.get(`${path}/${id}`, options)
  }
}

export const requestLogsApi = resourceApi('/system/request_logs')
export const exceptionIncidentsApi = resourceApi('/system/exception_incidents')
export const notificationDeliveriesApi = resourceApi('/system/notification_deliveries')
export const backgroundTasksApi = resourceApi('/system/background_tasks')

export function exportRequestLogs(params) {
  return request.post(
    '/system/request_logs/export',
    { params },
    { rawResponse: true, responseType: 'blob' }
  )
}

export function resolveExceptionIncident(id, data) {
  return request.post(`/system/exception_incidents/${id}/resolve`, data)
}

export function ignoreExceptionIncident(id, data) {
  return request.post(`/system/exception_incidents/${id}/ignore`, data)
}

export function reopenExceptionIncident(id, data) {
  return request.post(`/system/exception_incidents/${id}/reopen`, data)
}

export function retryNotificationDelivery(id) {
  return request.post(`/system/notification_deliveries/${id}/retry`)
}

export function retryBackgroundTask(id) {
  return request.post(`/system/background_tasks/${id}/retry`)
}

export function getBackgroundTaskOverview() {
  return request.get('/system/background_tasks/overview')
}

export const notificationCampaignsApi = resourceApi('/system/notification_campaigns')

export function getNotificationCampaignAudienceOptions(params) {
  return request.get('/system/notification_campaigns/audience_options', { params })
}

export function createNotificationCampaign(data) {
  return request.post('/system/notification_campaigns', data)
}

export function updateNotificationCampaign(id, data) {
  return request.patch(`/system/notification_campaigns/${id}`, data)
}

export function previewNotificationCampaign(data) {
  return request.post('/system/notification_campaigns/preview', data)
}

export function sendNotificationCampaign(id) {
  return request.post(`/system/notification_campaigns/${id}/send`)
}

export function scheduleNotificationCampaign(id, scheduledAt) {
  return request.post(`/system/notification_campaigns/${id}/schedule`, { scheduledAt })
}

export function cancelNotificationCampaign(id) {
  return request.post(`/system/notification_campaigns/${id}/cancel`)
}

export function getNotificationCampaignReport(id, params) {
  return request.get(`/system/notification_campaigns/${id}/report`, { params })
}
