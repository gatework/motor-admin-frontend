import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import { describe, expect, it } from 'vitest'

import RequestLogDetail from '@/views/system/monitor/RequestLogDetail.vue'

const detail = {
  id: 262,
  traceId: '432f798e-c86f-46fd-b932-e39dfda5f0ce',
  username: 'admin',
  actorUserId: 1,
  effectiveUserId: 1,
  sessionId: 2,
  auditCategory: 'access',
  endpointKey: 'POST /api/v1/system/invitations',
  requestMethod: 'GET',
  requestUrl: 'http://localhost:3000/api/v1/system/invitations/options',
  requestPath: '/api/v1/system/invitations/options',
  controller: 'api/system/invitations',
  action: 'options',
  responseStatus: 200,
  success: true,
  ip: '::1',
  locale: 'zh-CN',
  durationMs: 38,
  startedAt: '2026-07-14T00:00:00Z',
  finishedAt: '2026-07-14T00:00:00Z',
  requestParams: { departmentId: 1 },
  requestBytes: 24,
  responseBody: { code: 0, data: [] },
  responseBytes: 128,
  auditMetadata: { source: 'admin' },
  truncatedFields: []
}

describe('request log detail', () => {
  it('presents operational fields before the raw JSON record', async () => {
    const wrapper = mount(RequestLogDetail, {
      props: { detail },
      global: { plugins: [ElementPlus] }
    })

    expect(wrapper.text()).toContain('/api/v1/system/invitations/options')
    expect(wrapper.text()).toContain('响应状态')
    expect(wrapper.text()).toContain('38 ms')
    expect(wrapper.text()).toContain('访问身份')
    expect(wrapper.text()).toContain('POST /api/v1/system/invitations')

    const requestTab = wrapper.findAll('.el-tabs__item').find((item) => item.text() === '请求')
    await requestTab.trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('请求端点')
    expect(wrapper.text()).toContain('请求参数')
    expect(wrapper.text()).toContain('departmentId')
    wrapper.unmount()
  })
})
