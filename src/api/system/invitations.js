import request from '@/utils/request'

export function listInvitations(params, options = {}) {
  return request.get('/system/invitations', { ...options, params })
}

export function getInvitation(id) {
  return request.get(`/system/invitations/${id}`)
}

export function getInvitationFilterOptions(options = {}) {
  return request.get('/system/invitations/filter_options', options)
}

export function getInvitationCreateOptions(params) {
  return request.get('/system/invitations/create_options', { params })
}

export function createInvitation(data) {
  return request.post('/system/invitations', data)
}

export function resendInvitation(id) {
  return request.post(`/system/invitations/${id}/resend`)
}

export function revokeInvitation(id) {
  return request.post(`/system/invitations/${id}/revoke`)
}
