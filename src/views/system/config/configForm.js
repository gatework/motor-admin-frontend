const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

const otherCategory = {
  key: 'other',
  label: '其他配置',
  description: '未分类的配置项',
  sortOrder: 999
}

export function groupConfigs(configs = []) {
  const groups = new Map()
  configs.forEach((config, index) => {
    const category = normalizeCategory(config.category)
    const group = groups.get(category.key) || { ...category, items: [] }
    group.items.push({ ...config, __index: index })
    groups.set(category.key, group)
  })
  return Array.from(groups.values())
    .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
    .map((group) => ({
      ...group,
      items: group.items
        .sort((a, b) => a.__index - b.__index)
        .map(({ __index: _index, ...item }) => item)
    }))
}

export function buildInitialForm(config) {
  const value = config?.value || {}
  return (config?.fields || []).reduce((result, field) => {
    result[field.key] = normalizeValue(field, value[field.key])
    return result
  }, {})
}

export function buildPayload(config, form, clearSensitiveMap = {}) {
  return (config?.fields || []).reduce((result, field) => {
    const value = form[field.key]
    if (shouldKeepSensitive(field, value, clearSensitiveMap)) {
      result[field.key] = '[FILTERED]'
    } else if (isListField(field)) {
      result[field.key] = Array.from(value || [])
    } else {
      result[field.key] = value
    }
    return result
  }, {})
}

export function buildRules(config) {
  return (config?.fields || []).reduce((result, field) => {
    result[field.key] = [
      {
        validator: (_rule, value, callback) => {
          const message = validateField(field, value)
          if (message) callback(new Error(message))
          else callback()
        },
        trigger: 'blur'
      }
    ]
    return result
  }, {})
}

export function isEmailTestConfig(config) {
  return ['email.smtp', 'notifications.email_alerts'].includes(config?.key)
}

export function isWebhookTestConfig(config) {
  return config?.key === 'notifications.webhook_alerts'
}

export function isListField(field) {
  return ['string_list', 'email_list'].includes(field.type)
}

export function normalizeOptions(options = []) {
  const labels = {
    disabled: '完全关闭',
    invite_only: '仅邀请注册',
    open: '开放注册'
  }
  return options.map((option) =>
    option && typeof option === 'object'
      ? {
          label: option.label ?? option.name ?? option.value,
          value: option.value ?? option.key ?? option.label
        }
      : { label: labels[option] || option, value: option }
  )
}

export function stringifySorted(value) {
  return JSON.stringify(value || {}, Object.keys(value || {}).sort())
}

function normalizeCategory(category) {
  return category?.key
    ? {
        key: category.key,
        label: category.label || otherCategory.label,
        description: category.description || '',
        sortOrder: category.sortOrder ?? otherCategory.sortOrder
      }
    : otherCategory
}

function normalizeValue(field, value) {
  const defaultValue = field.default ?? null
  if (isListField(field)) {
    if (Array.isArray(value)) return [...value]
    return Array.isArray(defaultValue) ? [...defaultValue] : []
  }
  // The API returns this sentinel for stored secrets. Keep it out of the input
  // while buildPayload continues to preserve the stored value on save.
  if (field.sensitive && value === '[FILTERED]') return ''
  if (field.type === 'boolean') return value ?? defaultValue ?? false
  if (field.type === 'integer') return value ?? defaultValue ?? null
  return value ?? defaultValue ?? ''
}

function shouldKeepSensitive(field, value, clearSensitiveMap) {
  return (
    field.sensitive && ['', null, '[FILTERED]'].includes(value) && !clearSensitiveMap[field.key]
  )
}

function validateField(field, value) {
  if (field.required && isEmpty(value)) return '请填写该配置项'
  if (field.type === 'integer' && !isEmpty(value)) {
    const number = Number(value)
    if (!Number.isInteger(number)) return '请输入整数'
    if (field.min !== undefined && field.min !== null && number < field.min)
      return `不能小于 ${field.min}`
    if (field.max !== undefined && field.max !== null && number > field.max)
      return `不能大于 ${field.max}`
  }
  if (field.type === 'email' && value && !emailPattern.test(String(value).trim()))
    return '邮箱格式不正确'
  if (
    field.type === 'email_list' &&
    Array.from(value || []).some((item) => !emailPattern.test(String(item).trim()))
  ) {
    return '邮箱列表中存在格式不正确的地址'
  }
  return ''
}

function isEmpty(value) {
  return (
    value === null ||
    value === undefined ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  )
}
