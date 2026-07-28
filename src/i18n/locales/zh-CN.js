export default {
  common: {
    search: '查询',
    reset: '重置',
    detail: '详情',
    retry: '重试',
    success: '成功',
    failed: '失败',
    status: '状态',
    createdAt: '创建时间',
    actions: '操作',
    language: '语言',
    chinese: '简体中文',
    english: 'English',
    noData: '暂无数据'
  },
  session: {
    expiringTitle: '会话即将到期',
    expiringMessage: '当前会话将在约 {minutes} 分钟后到期，是否继续登录？',
    continue: '继续登录',
    signOutLater: '暂不续期',
    refreshed: '会话已续期',
    missingRefreshedToken: '服务端未返回新的会话令牌'
  },
  routes: {
    systemMonitor: '运行监控',
    requestLogs: '请求日志',
    exceptions: '异常中心',
    deliveries: '通知投递',
    tasks: '任务中心'
  },
  monitor: {
    requestDescription: '查看所有 API 请求、响应、调用身份与耗时',
    exceptionDescription: '聚合应用与后台任务异常并跟踪处置状态',
    deliveryDescription: '查看站内信、邮件与 Webhook 投递状态',
    taskDescription: '查看 Sidekiq 后台任务生命周期与安全重试',
    path: '请求路径',
    method: '方法',
    responseStatus: '响应码',
    duration: '耗时',
    traceId: 'Trace ID',
    errorClass: '异常类',
    occurrences: '发生次数',
    severity: '级别',
    source: '来源',
    event: '事件',
    channel: '渠道',
    recipient: '目标',
    attempts: '尝试次数',
    jobClass: '任务类',
    queue: '队列'
  }
}
