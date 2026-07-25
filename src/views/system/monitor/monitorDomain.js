function option(value, label) {
  return Object.freeze({ value, label })
}

export const MONITOR_STATUS_OPTIONS = Object.freeze({
  exception: [option('open', '待处理'), option('resolved', '已解决'), option('ignored', '已忽略')],
  delivery: [
    option('pending', '待投递'),
    option('delivered', '已投递'),
    option('failed', '失败'),
    option('skipped', '已跳过')
  ],
  task: [
    option('scheduled', '定时'),
    option('queued', '排队中'),
    option('running', '执行中'),
    option('retrying', '重试中'),
    option('succeeded', '成功'),
    option('failed', '失败'),
    option('discarded', '已丢弃'),
    option('enqueue_failed', '入队失败')
  ]
})

export const EXCEPTION_SEVERITY_OPTIONS = Object.freeze([
  option('warning', '警告'),
  option('error', '错误'),
  option('fatal', '致命')
])

export const EXCEPTION_SOURCE_OPTIONS = Object.freeze([
  option('api', 'API 请求'),
  option('background_job', '后台任务')
])

export const DELIVERY_CHANNEL_OPTIONS = Object.freeze([
  option('in_app', '站内信'),
  option('email', '邮件'),
  option('webhook', 'Webhook')
])

export function incidentResolutionNoteError(status, value) {
  if (status === 'open' || String(value || '').trim()) return ''
  return '请输入处理说明'
}
