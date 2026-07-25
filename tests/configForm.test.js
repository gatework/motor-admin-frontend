import { describe, expect, it } from 'vitest'

import {
  buildInitialForm,
  buildPayload,
  buildRules,
  groupConfigs
} from '@/views/system/config/configForm'

const config = {
  key: 'email.smtp',
  category: { key: 'mail', label: '邮件', sortOrder: 20 },
  fields: [
    { key: 'address', label: '服务器', type: 'string', required: true, default: '' },
    {
      key: 'port',
      label: '端口',
      type: 'integer',
      required: true,
      default: 587,
      min: 1,
      max: 65535
    },
    {
      key: 'password',
      label: '密码',
      type: 'password',
      sensitive: true,
      clearable: true,
      default: null
    },
    { key: 'recipients', label: '收件人', type: 'email_list', default: [] }
  ],
  value: {
    address: 'smtp.example.com',
    password: '[FILTERED]',
    recipients: ['admin@example.com']
  }
}

describe('configForm', () => {
  it('groups configs by backend category metadata', () => {
    const groups = groupConfigs([
      config,
      {
        ...config,
        key: 'security.login',
        category: { key: 'security', label: '安全', sortOrder: 10 }
      }
    ])
    expect(groups.map((group) => group.key)).toEqual(['security', 'mail'])
  })

  it('preserves sensitive values unless explicitly cleared', () => {
    const form = buildInitialForm(config)
    form.password = ''
    expect(buildPayload(config, form, {})).toMatchObject({ password: '[FILTERED]' })
    expect(buildPayload(config, form, { password: true })).toMatchObject({ password: '' })
  })

  it('validates integer bounds and email lists', () => {
    const rules = buildRules(config)
    const integerValidator = rules.port[0].validator
    const emailValidator = rules.recipients[0].validator

    integerValidator({}, 0, (error) => {
      expect(error.message).toContain('不能小于')
    })

    emailValidator({}, ['bad-email'], (error) => {
      expect(error.message).toContain('邮箱列表')
    })
  })
})
