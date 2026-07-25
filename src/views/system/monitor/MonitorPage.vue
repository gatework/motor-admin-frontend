<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'

import {
  backgroundTasksApi,
  exceptionIncidentsApi,
  exportRequestLogs,
  getBackgroundTaskOverview,
  ignoreExceptionIncident,
  notificationDeliveriesApi,
  reopenExceptionIncident,
  resolveExceptionIncident,
  requestLogsApi,
  retryBackgroundTask,
  retryNotificationDelivery
} from '@/api/system/monitor'
import JsonViewer from '@/components/common/JsonViewer.vue'
import CrudPage from '@/components/crud/CrudPage.vue'
import DetailDrawer from '@/components/crud/DetailDrawer.vue'
import { useCrud } from '@/composables/useCrud'
import { useI18n } from '@/i18n'
import { formatDateTime } from '@/utils/format'
import RequestLogDetail from '@/views/system/monitor/RequestLogDetail.vue'
import {
  DELIVERY_CHANNEL_OPTIONS,
  EXCEPTION_SEVERITY_OPTIONS,
  EXCEPTION_SOURCE_OPTIONS,
  incidentResolutionNoteError,
  MONITOR_STATUS_OPTIONS
} from '@/views/system/monitor/monitorDomain'

const props = defineProps({
  kind: { type: String, required: true }
})

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const detailVisible = ref(false)
const detailLoading = ref(false)
const detailError = ref(null)
const detail = ref(null)
const detailId = ref(null)
const taskOverview = ref(null)
const taskOverviewLoading = ref(false)

const definitions = computed(
  () =>
    ({
      request: {
        title: t('routes.requestLogs'),
        description: t('monitor.requestDescription'),
        api: requestLogsApi,
        operation: 'view',
        columns: [
          { prop: 'requestMethod', label: t('monitor.method'), width: 90 },
          { prop: 'requestPath', label: t('monitor.path'), minWidth: 260 },
          { prop: 'username', label: 'User', minWidth: 120 },
          { prop: 'endpointKey', label: '接口标识', minWidth: 280 },
          { prop: 'authorizationResult', label: '授权结果', width: 100, slot: 'status' },
          { prop: 'credentialType', label: '凭证类型', width: 110 },
          { prop: 'activeRoleName', label: '活动角色', minWidth: 120 },
          {
            prop: 'responseStatus',
            label: t('monitor.responseStatus'),
            width: 100,
            slot: 'status'
          },
          { prop: 'durationMs', label: t('monitor.duration'), width: 100, slot: 'duration' },
          { prop: 'traceId', label: t('monitor.traceId'), minWidth: 180, copyable: true },
          { prop: 'startedAt', label: t('common.createdAt'), minWidth: 180, slot: 'time' }
        ]
      },
      exception: {
        title: t('routes.exceptions'),
        description: t('monitor.exceptionDescription'),
        api: exceptionIncidentsApi,
        operation: 'view',
        columns: [
          { prop: 'errorClass', label: t('monitor.errorClass'), minWidth: 220 },
          { prop: 'severity', label: t('monitor.severity'), width: 100, slot: 'status' },
          { prop: 'status', label: t('common.status'), width: 100, slot: 'status' },
          { prop: 'occurrenceCount', label: t('monitor.occurrences'), width: 110 },
          { prop: 'source', label: t('monitor.source'), width: 120 },
          { prop: 'lastOccurredAt', label: t('common.createdAt'), minWidth: 180, slot: 'time' }
        ]
      },
      delivery: {
        title: t('routes.deliveries'),
        description: t('monitor.deliveryDescription'),
        api: notificationDeliveriesApi,
        operation: 'view',
        columns: [
          { prop: 'event', label: t('monitor.event'), minWidth: 190 },
          { prop: 'channel', label: t('monitor.channel'), width: 110 },
          { prop: 'status', label: t('common.status'), width: 100, slot: 'status' },
          { prop: 'recipient', label: t('monitor.recipient'), minWidth: 180 },
          { prop: 'attemptCount', label: t('monitor.attempts'), width: 100 },
          { prop: 'createdAt', label: t('common.createdAt'), minWidth: 180, slot: 'time' }
        ]
      },
      task: {
        title: t('routes.tasks'),
        description: t('monitor.taskDescription'),
        api: backgroundTasksApi,
        operation: 'view',
        columns: [
          { prop: 'jobClass', label: t('monitor.jobClass'), minWidth: 240 },
          { prop: 'queueName', label: t('monitor.queue'), width: 110 },
          { prop: 'status', label: t('common.status'), width: 110, slot: 'status' },
          { prop: 'attemptCount', label: t('monitor.attempts'), width: 100 },
          { prop: 'durationMs', label: t('monitor.duration'), width: 100, slot: 'duration' },
          { prop: 'createdAt', label: t('common.createdAt'), minWidth: 180, slot: 'time' }
        ]
      }
    })[props.kind]
)

const crud = useCrud({
  listApi: (query, options) => definitions.value.api.list(query, options),
  defaultQuery: {
    keyword: '',
    ...(props.kind === 'request' ? {} : { status: '' }),
    startTime: '',
    endTime: ''
  }
})

const searchFields = computed(() => [
  { key: 'keyword', label: t('common.search') },
  ...(props.kind === 'request'
    ? [
        {
          key: 'auditCategory',
          label: '审计分类',
          type: 'select',
          options: [
            { label: '访问', value: 'access' },
            { label: '认证', value: 'authentication' },
            { label: '业务', value: 'business' },
            { label: '安全', value: 'security' }
          ]
        },
        {
          key: 'requestMethod',
          label: t('monitor.method'),
          type: 'select',
          options: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'].map((value) => ({
            label: value,
            value
          }))
        },
        { key: 'responseStatus', label: t('monitor.responseStatus'), advanced: true },
        { key: 'endpointKey', label: '接口标识', advanced: true },
        {
          key: 'authorizationScope',
          label: '授权范围',
          type: 'select',
          advanced: true,
          options: [
            { label: '公开接口', value: 'public' },
            { label: '登录用户', value: 'authenticated' },
            { label: '角色权限', value: 'rbac' },
            { label: '未分类', value: 'unclassified' }
          ]
        },
        {
          key: 'authorizationResult',
          label: '授权结果',
          type: 'select',
          advanced: true,
          options: [
            { label: '允许', value: 'allowed' },
            { label: '拒绝', value: 'denied' },
            { label: '异常', value: 'error' }
          ]
        },
        {
          key: 'denialReason',
          label: '拒绝原因',
          type: 'select',
          advanced: true,
          options: [
            { label: '未认证', value: 'unauthenticated' },
            { label: '缺少权限', value: 'permission_missing' },
            { label: '接口未分类', value: 'endpoint_unclassified' },
            { label: '凭证不允许', value: 'credential_not_allowed' },
            { label: 'API Key 范围', value: 'api_key_scope' },
            { label: '数据范围', value: 'data_scope' },
            { label: '身份代入只读', value: 'impersonation_read_only' },
            { label: '需要安全验证', value: 'step_up_required' },
            { label: '其他禁止', value: 'forbidden' }
          ]
        },
        {
          key: 'credentialType',
          label: '凭证类型',
          type: 'select',
          advanced: true,
          options: [
            { label: '登录会话', value: 'session' },
            { label: 'API Key', value: 'api_key' },
            { label: '身份代入', value: 'impersonation' }
          ]
        },
        { key: 'rejectionReason', label: '业务拒绝原因', advanced: true },
        { key: 'activeRoleId', label: '活动角色 ID', advanced: true },
        { key: 'userId', label: '用户 ID', advanced: true }
      ]
    : []),
  ...(props.kind === 'request'
    ? []
    : [
        {
          key: 'status',
          label: t('common.status'),
          type: 'select',
          options: MONITOR_STATUS_OPTIONS[props.kind] || [],
          advanced: true
        }
      ]),
  ...(props.kind === 'exception'
    ? [
        {
          key: 'severity',
          label: t('monitor.severity'),
          type: 'select',
          options: EXCEPTION_SEVERITY_OPTIONS,
          advanced: true
        },
        {
          key: 'source',
          label: t('monitor.source'),
          type: 'select',
          options: EXCEPTION_SOURCE_OPTIONS,
          advanced: true
        }
      ]
    : []),
  ...(props.kind === 'delivery'
    ? [
        {
          key: 'channel',
          label: t('monitor.channel'),
          type: 'select',
          options: DELIVERY_CHANNEL_OPTIONS,
          advanced: true
        },
        { key: 'event', label: t('monitor.event'), advanced: true }
      ]
    : []),
  ...(props.kind === 'task'
    ? [
        {
          key: 'queueName',
          label: t('monitor.queue'),
          type: 'select',
          options: () =>
            (taskOverview.value?.filters?.queueNames || []).map((value) => ({
              label: value,
              value
            }))
        },
        {
          key: 'jobClass',
          label: t('monitor.jobClass'),
          type: 'select',
          advanced: true,
          options: () =>
            (taskOverview.value?.filters?.jobClasses || []).map((value) => ({
              label: value,
              value
            }))
        }
      ]
    : []),
  {
    key: 'timeRange',
    label: t('common.createdAt'),
    type: 'dateRange',
    advanced: true,
    rangeKeys: ['startTime', 'endTime']
  }
])

const rowActions = computed(() => {
  const actions = [
    {
      key: 'detail',
      label: t('common.detail'),
      operation: definitions.value.operation,
      icon: 'View',
      onClick: openDetail
    }
  ]
  if (props.kind === 'delivery') {
    actions.push({
      key: 'retry',
      label: t('common.retry'),
      operation: 'retry',
      onClick: retryDelivery
    })
  }
  if (props.kind === 'task') {
    actions.push({
      key: 'retry',
      label: t('common.retry'),
      operation: 'retry',
      onClick: retryTask
    })
  }
  if (props.kind === 'exception') {
    actions.push(
      {
        key: 'resolve',
        label: '标记解决',
        operation: 'resolve',
        onClick: (row) => transitionIncident(row, 'resolved')
      },
      {
        key: 'ignore',
        label: '忽略',
        operation: 'ignore',
        onClick: (row) => transitionIncident(row, 'ignored')
      },
      {
        key: 'reopen',
        label: '重新打开',
        operation: 'reopen',
        onClick: (row) => transitionIncident(row, 'open')
      }
    )
  }
  return actions
})

const exportConfig = computed(() =>
  props.kind === 'request'
    ? {
        request: exportRequestLogs,
        operation: 'export',
        fileName: 'request-logs.csv'
      }
    : null
)

async function openDetail(row) {
  detailId.value = row.id
  detailVisible.value = true
  detailLoading.value = true
  detailError.value = null
  try {
    detail.value = await definitions.value.api.get(row.id)
  } catch (error) {
    detailError.value = error
  } finally {
    detailLoading.value = false
  }
}

async function retryDelivery(row) {
  await retryNotificationDelivery(row.id)
  ElMessage.success(t('common.success'))
  await crud.loadData()
}

async function retryTask(row) {
  await retryBackgroundTask(row.id)
  ElMessage.success(t('common.success'))
  await crud.loadData()
  await loadTaskOverview()
}

async function transitionIncident(row, status) {
  const labels = { resolved: '标记为已解决', ignored: '忽略', open: '重新打开' }
  const noteRequired = status !== 'open'
  let resolutionNote = ''
  try {
    const result = await ElMessageBox.prompt(
      `确定将 ${row.errorClass} ${labels[status]}？`,
      t('routes.exceptions'),
      {
        inputPlaceholder: noteRequired ? '处理说明（必填）' : '处理说明（可选）',
        inputValidator: (value) => incidentResolutionNoteError(status, value) || true,
        confirmButtonText: labels[status],
        cancelButtonText: '取消'
      }
    )
    resolutionNote = String(result.value || '').trim()
  } catch {
    return
  }
  const api = {
    resolved: resolveExceptionIncident,
    ignored: ignoreExceptionIncident,
    open: reopenExceptionIncident
  }[status]
  await api(row.id, { resolutionNote })
  await crud.loadData()
}

async function loadTaskOverview() {
  if (props.kind !== 'task') return
  taskOverviewLoading.value = true
  try {
    taskOverview.value = await getBackgroundTaskOverview()
  } finally {
    taskOverviewLoading.value = false
  }
}

async function openRelated(kind, id) {
  detailVisible.value = false
  await router.push({ path: `/system/monitor/${kind}`, query: { detailId: id } })
}

onMounted(async () => {
  await Promise.all([crud.loadData(), loadTaskOverview()])
  if (route.query.detailId) await openDetail({ id: route.query.detailId })
})
</script>

<template>
  <CrudPage
    :title="definitions.title"
    :description="definitions.description"
    :crud="crud"
    :columns="definitions.columns"
    :search-fields="searchFields"
    :row-actions="rowActions"
    :export-config="exportConfig"
    :table-key="`system-monitor-${kind}`"
    :table-title="definitions.title"
    action-column-width="150"
  >
    <template v-if="kind === 'task'" #before>
      <el-alert
        v-if="taskOverview && !taskOverview.available"
        type="warning"
        :closable="false"
        title="Sidekiq 状态暂不可用"
      />
      <div v-else v-loading="taskOverviewLoading" class="task-overview">
        <article v-for="key in ['busy', 'enqueued', 'scheduled', 'retries', 'dead']" :key="key">
          <span>{{
            { busy: 'Worker', enqueued: '排队', scheduled: '定时', retries: '重试', dead: '死亡' }[
              key
            ]
          }}</span>
          <strong>{{ taskOverview?.[key] ?? '-' }}</strong>
        </article>
        <article>
          <span>通知 Outbox</span>
          <strong>{{ taskOverview?.notificationOutbox?.pending ?? '-' }}</strong>
        </article>
      </div>
    </template>
    <template #status="{ row, column }">
      <el-tag effect="plain">{{ row[column.prop] ?? '-' }}</el-tag>
    </template>
    <template #duration="{ row }">{{ row.durationMs ?? 0 }}ms</template>
    <template #time="{ row, column }">{{ formatDateTime(row[column.prop]) }}</template>
    <template #after>
      <DetailDrawer
        v-model="detailVisible"
        :title="`${definitions.title} · ${t('common.detail')}`"
        size="900px"
        :loading="detailLoading"
        :error="detailError"
        @reload="openDetail({ id: detailId })"
      >
        <RequestLogDetail v-if="detail && kind === 'request'" :detail="detail" />
        <template v-else-if="detail">
          <JsonViewer title="完整记录" :value="detail" />
          <div v-if="kind === 'exception'" class="related-records">
            <template v-for="occurrence in detail.occurrences || []" :key="occurrence.id">
              <el-button
                v-if="occurrence.requestLogId"
                link
                type="primary"
                @click="openRelated('request', occurrence.requestLogId)"
              >
                请求日志 #{{ occurrence.requestLogId }}
              </el-button>
              <el-button
                v-if="occurrence.backgroundTaskId"
                link
                type="primary"
                @click="openRelated('task', occurrence.backgroundTaskId)"
              >
                后台任务 #{{ occurrence.backgroundTaskId }}
              </el-button>
            </template>
          </div>
        </template>
        <el-empty v-else-if="!detailLoading" description="暂无详情数据" :image-size="80" />
      </DetailDrawer>
    </template>
  </CrudPage>
</template>

<style scoped>
.task-overview {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 14px;
}

.task-overview article {
  display: grid;
  gap: 5px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 12px;
  background: var(--card-bg);
}

.task-overview span {
  color: var(--muted-text);
  font-size: 12px;
}

.task-overview strong {
  font-size: 22px;
}

.related-records {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

@media (max-width: 900px) {
  .task-overview {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
