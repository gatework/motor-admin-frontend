export default {
  common: {
    search: 'Search',
    reset: 'Reset',
    detail: 'Details',
    retry: 'Retry',
    success: 'Succeeded',
    failed: 'Failed',
    status: 'Status',
    createdAt: 'Created at',
    actions: 'Actions',
    language: 'Language',
    chinese: '简体中文',
    english: 'English',
    noData: 'No data'
  },
  session: {
    expiringTitle: 'Session expiring',
    expiringMessage: 'Your session expires in about {minutes} minutes. Continue signing in?',
    continue: 'Continue session',
    signOutLater: 'Not now',
    refreshed: 'Session renewed',
    missingRefreshedToken: 'The server did not return a renewed session token'
  },
  routes: {
    systemMonitor: 'Runtime monitoring',
    requestLogs: 'Request logs',
    exceptions: 'Exceptions',
    deliveries: 'Deliveries',
    tasks: 'Tasks'
  },
  monitor: {
    requestDescription: 'Inspect every API request, response, identity and duration',
    exceptionDescription: 'Aggregate and resolve application and background-job exceptions',
    deliveryDescription: 'Inspect in-app, email and webhook delivery state',
    taskDescription: 'Inspect Sidekiq task lifecycle and controlled retries',
    path: 'Request path',
    method: 'Method',
    responseStatus: 'Response',
    duration: 'Duration',
    traceId: 'Trace ID',
    errorClass: 'Exception class',
    occurrences: 'Occurrences',
    severity: 'Severity',
    source: 'Source',
    event: 'Event',
    channel: 'Channel',
    recipient: 'Recipient',
    attempts: 'Attempts',
    jobClass: 'Job class',
    queue: 'Queue'
  }
}
