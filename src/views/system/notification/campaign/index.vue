<script setup>
import { ElMessage } from 'element-plus'
import { computed, onMounted, reactive, ref } from 'vue'

import {
  cancelNotificationCampaign,
  createNotificationCampaign,
  getNotificationCampaignAudienceOptions,
  getNotificationCampaignReport,
  notificationCampaignsApi,
  previewNotificationCampaign,
  scheduleNotificationCampaign,
  sendNotificationCampaign,
  updateNotificationCampaign
} from '@/api/system/monitor'
import CrudPage from '@/components/crud/CrudPage.vue'
import CrudDrawer from '@/components/crud/CrudDrawer.vue'
import { useCrud } from '@/composables/useCrud'
import { formatDateTime } from '@/utils/format'

defineOptions({ name: 'SystemNotificationCampaignPage' })

const formRef = ref()
const editorVisible = ref(false)
const saving = ref(false)
const previewing = ref(false)
const preview = ref(null)
const originalSnapshot = ref('')
const scheduleVisible = ref(false)
const scheduleSaving = ref(false)
const schedulingCampaign = ref(null)
const scheduledAt = ref('')
const reportVisible = ref(false)
const reportLoading = ref(false)
const report = ref(null)
const reportCampaignId = ref(null)
const reportPage = ref(1)
const reportPageSize = ref(20)
const audienceOptions = ref([])
const audienceLoading = ref(false)
let audienceRequestId = 0

const form = reactive({
  id: null,
  title: '',
  content: '',
  category: 'system',
  targetType: 'user',
  targetIds: [],
  channels: ['in_app'],
  targetPath: ''
})

const crud = useCrud({
  listApi: notificationCampaignsApi.list,
  defaultQuery: { keyword: '', dispatchState: '', targetType: '', channel: '' }
})

const columns = [
  { prop: 'title', label: '活动名称', minWidth: 220, hideable: false },
  { prop: 'dispatchState', label: '分发状态', width: 110, slot: 'status' },
  { prop: 'deliveryState', label: '投递状态', width: 110, slot: 'deliveryState' },
  { prop: 'targetType', label: '受众', width: 110, slot: 'targetType' },
  { prop: 'channels', label: '渠道', minWidth: 150, slot: 'channels' },
  { prop: 'recipientCount', label: '收件人数', width: 100 },
  { prop: 'scheduledAt', label: '定时发送', minWidth: 170, slot: 'scheduledAt' },
  { prop: 'createdAt', label: '创建时间', minWidth: 170, slot: 'createdAt' }
]

const searchFields = [
  { key: 'keyword', label: '关键字', props: { placeholder: '名称/内容' } },
  {
    key: 'dispatchState',
    label: '分发状态',
    type: 'select',
    options: ['draft', 'scheduled', 'dispatching', 'dispatched', 'cancelled', 'failed'].map(
      (value) => ({ label: dispatchStateLabel(value), value })
    )
  },
  {
    key: 'targetType',
    label: '受众类型',
    type: 'select',
    advanced: true,
    options: targetTypeOptions()
  },
  {
    key: 'channel',
    label: '渠道',
    type: 'select',
    advanced: true,
    options: [
      { label: '站内信', value: 'in_app' },
      { label: '邮件', value: 'email' }
    ]
  }
]

const toolbarActions = [
  {
    key: 'create',
    label: '新建消息活动',
    operation: 'create',
    type: 'primary',
    icon: 'Plus',
    onClick: openCreate
  }
]

const rowActions = [
  {
    key: 'edit',
    label: '编辑',
    operation: 'update',
    onClick: openEdit
  },
  {
    key: 'send',
    label: '立即发送',
    operation: 'send',
    confirm: (row) => `确定立即发送活动「${row.title}」？发送开始后会冻结收件人快照。`,
    onClick: sendNow
  },
  {
    key: 'schedule',
    label: '定时发送',
    operation: 'schedule',
    onClick: openSchedule
  },
  {
    key: 'cancel',
    label: '取消',
    operation: 'cancel',
    danger: true,
    confirm: (row) => `确定取消活动「${row.title}」？`,
    onClick: cancel
  },
  {
    key: 'report',
    label: '投递报告',
    operation: 'view_report',
    onClick: openReport
  }
]

const rules = {
  title: [{ required: true, message: '请输入活动名称', trigger: 'blur' }],
  content: [{ required: true, message: '请输入通知内容', trigger: 'blur' }],
  category: [{ required: true, message: '请选择通知分类', trigger: 'change' }],
  targetType: [{ required: true, message: '请选择受众类型', trigger: 'change' }],
  targetIds: [
    {
      validator: (_rule, value, callback) => {
        if (form.targetType === 'all' || value.length) callback()
        else callback(new Error('至少选择一个目标'))
      },
      trigger: 'change'
    }
  ],
  channels: [
    { required: true, type: 'array', min: 1, message: '至少选择一个发送渠道', trigger: 'change' }
  ]
}

const isDirty = computed(() => JSON.stringify(formPayload()) !== originalSnapshot.value)
const reportRecipients = computed(() => report.value?.recipients || { items: [], total: 0 })
const audienceFieldLabel = computed(
  () =>
    ({ user: '选择用户', role: '选择角色', department: '选择部门' })[form.targetType] || '选择受众'
)

function targetTypeOptions() {
  return [
    { label: '指定用户', value: 'user' },
    { label: '指定角色', value: 'role' },
    { label: '指定部门', value: 'department' },
    { label: '全部启用用户', value: 'all' }
  ]
}

function dispatchStateLabel(status) {
  return (
    {
      draft: '草稿',
      scheduled: '待发送',
      dispatching: '快照生成中',
      dispatched: '已创建投递',
      cancelled: '已取消',
      failed: '失败'
    }[status] || status
  )
}

function targetTypeLabel(type) {
  return targetTypeOptions().find((item) => item.value === type)?.label || type
}

function dispatchStateType(status) {
  return (
    {
      draft: 'info',
      scheduled: 'warning',
      dispatching: 'primary',
      dispatched: 'success',
      cancelled: 'info',
      failed: 'danger'
    }[status] || 'info'
  )
}

function deliveryStateLabel(status) {
  return (
    {
      not_started: '未开始',
      pending: '投递中',
      succeeded: '全部成功',
      partial_failed: '部分失败',
      failed: '全部失败',
      skipped: '已跳过'
    }[status] || status || '-'
  )
}

function deliveryStateType(status) {
  return (
    {
      not_started: 'info',
      pending: 'primary',
      succeeded: 'success',
      partial_failed: 'warning',
      failed: 'danger',
      skipped: 'info'
    }[status] || 'info'
  )
}

function formPayload() {
  return {
    title: form.title.trim(),
    content: form.content.trim(),
    category: form.category,
    targetType: form.targetType,
    targetIds:
      form.targetType === 'all'
        ? []
        : [...new Set(form.targetIds.map((value) => Number(value)).filter(Number.isInteger))],
    channels: [...form.channels],
    targetPath: form.targetPath.trim() || null
  }
}

function normalizeAudienceOptions(result) {
  const items = Array.isArray(result) ? result : result?.items || []
  return items
    .map((item) => {
      const source = typeof item === 'object' ? item : { id: item }
      const value = Number(source.value ?? source.id)
      return {
        value,
        label:
          source.label ||
          source.name ||
          source.username ||
          source.code ||
          `#${source.value ?? source.id}`
      }
    })
    .filter((item) => Number.isInteger(item.value))
}

function mergeAudienceOptions(items) {
  const selected = new Set(form.targetIds.map(String))
  const retained = audienceOptions.value.filter((item) => selected.has(String(item.value)))
  const merged = [...retained, ...items]
  audienceOptions.value = merged.filter(
    (item, index) =>
      merged.findIndex((candidate) => String(candidate.value) === String(item.value)) === index
  )
}

async function loadAudienceOptions(keyword = '') {
  if (form.targetType === 'all') {
    audienceOptions.value = []
    return
  }

  const requestId = ++audienceRequestId
  audienceLoading.value = true
  try {
    const result = await getNotificationCampaignAudienceOptions({
      targetType: form.targetType,
      keyword: keyword.trim() || undefined
    })
    if (requestId === audienceRequestId) mergeAudienceOptions(normalizeAudienceOptions(result))
  } finally {
    if (requestId === audienceRequestId) audienceLoading.value = false
  }
}

function changeTargetType() {
  audienceRequestId += 1
  form.targetIds = []
  audienceOptions.value = []
  preview.value = null
  formRef.value?.clearValidate('targetIds')
  void loadAudienceOptions()
}

function resetForm(campaign = {}) {
  Object.assign(form, {
    id: campaign.id || null,
    title: campaign.title || '',
    content: campaign.content || '',
    category: campaign.category || 'system',
    targetType: campaign.targetType || 'user',
    targetIds: [...(campaign.targetIds || [])],
    channels: [...(campaign.channels || ['in_app'])],
    targetPath: campaign.targetPath || ''
  })
  audienceOptions.value = (campaign.targetOptions || form.targetIds).map((item) => {
    const source = typeof item === 'object' ? item : { id: item }
    return {
      value: Number(source.value ?? source.id),
      label: source.label || source.name || source.username || source.code || `#${source.id}`
    }
  })
  preview.value = null
  originalSnapshot.value = JSON.stringify(formPayload())
  formRef.value?.clearValidate()
}

function openCreate() {
  resetForm()
  editorVisible.value = true
  void loadAudienceOptions()
}

async function openEdit(row) {
  resetForm(await notificationCampaignsApi.get(row.id))
  editorVisible.value = true
  await loadAudienceOptions()
}

async function save() {
  await formRef.value?.validate()
  saving.value = true
  try {
    const payload = formPayload()
    if (form.id) await updateNotificationCampaign(form.id, payload)
    else await createNotificationCampaign(payload)
    ElMessage.success('消息活动已保存')
    editorVisible.value = false
    await crud.reload()
  } finally {
    saving.value = false
  }
}

async function loadPreview() {
  await formRef.value?.validateField(['targetType', 'targetIds'])
  previewing.value = true
  try {
    preview.value = await previewNotificationCampaign(formPayload())
  } finally {
    previewing.value = false
  }
}

async function sendNow(row) {
  await sendNotificationCampaign(row.id)
  ElMessage.success('活动已进入发送队列')
  await crud.reload()
}

function openSchedule(row) {
  schedulingCampaign.value = row
  scheduledAt.value = ''
  scheduleVisible.value = true
}

async function schedule() {
  if (!scheduledAt.value) return
  scheduleSaving.value = true
  try {
    await scheduleNotificationCampaign(schedulingCampaign.value.id, scheduledAt.value)
    ElMessage.success('定时发送已设置')
    scheduleVisible.value = false
    await crud.reload()
  } finally {
    scheduleSaving.value = false
  }
}

async function cancel(row) {
  await cancelNotificationCampaign(row.id)
  ElMessage.success('消息活动已取消')
  await crud.reload()
}

async function loadReport() {
  reportLoading.value = true
  try {
    report.value = await getNotificationCampaignReport(reportCampaignId.value, {
      page: reportPage.value,
      pageSize: reportPageSize.value
    })
  } finally {
    reportLoading.value = false
  }
}

function changeReportPageSize() {
  reportPage.value = 1
  void loadReport()
}

async function openReport(row) {
  reportCampaignId.value = row.id
  reportPage.value = 1
  reportVisible.value = true
  await loadReport()
}

onMounted(crud.loadData)
</script>

<template>
  <CrudPage
    title="消息分发"
    description="创建消息活动、预览受众并查看站内信与邮件投递结果"
    :crud="crud"
    :columns="columns"
    :search-fields="searchFields"
    :toolbar-actions="toolbarActions"
    :row-actions="rowActions"
    :row-action-limit="2"
    table-key="system-notification-campaigns"
    table-title="消息活动"
    action-column-width="180"
    mobile-title="title"
    mobile-subtitle="dispatchState"
  >
    <template #status="{ row }">
      <el-tag :type="dispatchStateType(row.dispatchState)">
        {{ dispatchStateLabel(row.dispatchState) }}
      </el-tag>
    </template>
    <template #deliveryState="{ row }">
      <el-tag :type="deliveryStateType(row.deliveryState)" effect="plain">
        {{ deliveryStateLabel(row.deliveryState) }}
      </el-tag>
    </template>
    <template #targetType="{ row }">{{ targetTypeLabel(row.targetType) }}</template>
    <template #channels="{ row }">
      <el-tag v-for="channel in row.channels" :key="channel" effect="plain">
        {{ channel === 'in_app' ? '站内信' : '邮件' }}
      </el-tag>
    </template>
    <template #scheduledAt="{ row }">{{ formatDateTime(row.scheduledAt) }}</template>
    <template #createdAt="{ row }">{{ formatDateTime(row.createdAt) }}</template>

    <template #after>
      <CrudDrawer
        v-model="editorVisible"
        :title="form.id ? '编辑消息活动' : '新建消息活动'"
        :loading="saving"
        :dirty="isDirty"
        size="760px"
        @submit="save"
      >
        <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
          <el-form-item label="活动名称" prop="title"
            ><el-input v-model="form.title"
          /></el-form-item>
          <el-form-item label="通知内容" prop="content">
            <el-input v-model="form.content" type="textarea" :rows="5" />
          </el-form-item>
          <div class="campaign-form-grid">
            <el-form-item label="通知分类" prop="category">
              <el-select v-model="form.category">
                <el-option label="系统" value="system" />
                <el-option label="安全" value="security" />
                <el-option label="待办" value="todo" />
              </el-select>
            </el-form-item>
            <el-form-item label="受众类型" prop="targetType">
              <el-select v-model="form.targetType" @change="changeTargetType">
                <el-option
                  v-for="item in targetTypeOptions()"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </div>
          <el-form-item
            v-if="form.targetType !== 'all'"
            :label="audienceFieldLabel"
            prop="targetIds"
          >
            <el-select
              v-model="form.targetIds"
              multiple
              filterable
              remote
              reserve-keyword
              remote-show-suffix
              :loading="audienceLoading"
              :remote-method="loadAudienceOptions"
              :placeholder="`搜索并${audienceFieldLabel}`"
            >
              <el-option
                v-for="item in audienceOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
          <el-alert
            v-else
            class="campaign-audience__all"
            type="info"
            :closable="false"
            show-icon
            title="发送开始时将冻结当前全部启用用户作为收件人快照。"
          />
          <el-form-item label="发送渠道" prop="channels">
            <el-checkbox-group v-model="form.channels">
              <el-checkbox value="in_app">站内信</el-checkbox>
              <el-checkbox value="email">邮件</el-checkbox>
            </el-checkbox-group>
          </el-form-item>
          <el-form-item label="目标路径">
            <el-input v-model="form.targetPath" placeholder="/system/...（可选）" />
          </el-form-item>
        </el-form>
        <div class="campaign-preview">
          <el-button :loading="previewing" @click="loadPreview">预览收件人</el-button>
          <span v-if="preview">预计 {{ preview.recipientCount }} 人</span>
          <el-tag
            v-for="recipient in preview?.sampleRecipients || []"
            :key="recipient.id"
            effect="plain"
          >
            {{ recipient.name || recipient.username }}
          </el-tag>
        </div>
      </CrudDrawer>

      <el-dialog v-model="scheduleVisible" title="设置定时发送" width="min(480px, 94vw)">
        <el-date-picker
          v-model="scheduledAt"
          type="datetime"
          value-format="YYYY-MM-DDTHH:mm:ssZ"
          placeholder="选择未来时间"
          style="width: 100%"
        />
        <template #footer>
          <el-button @click="scheduleVisible = false">取消</el-button>
          <el-button
            type="primary"
            :disabled="!scheduledAt"
            :loading="scheduleSaving"
            @click="schedule"
          >
            设置定时发送
          </el-button>
        </template>
      </el-dialog>

      <CrudDrawer
        v-model="reportVisible"
        title="消息活动投递报告"
        :show-footer="false"
        size="960px"
      >
        <div v-loading="reportLoading" class="campaign-report">
          <div class="campaign-report__summary">
            <article>
              <span>收件人</span><strong>{{ report?.summary?.recipientCount ?? '-' }}</strong>
            </article>
            <article>
              <span>投递记录</span><strong>{{ report?.summary?.deliveryCount ?? '-' }}</strong>
            </article>
          </div>
          <el-table :data="reportRecipients.items || []" border>
            <el-table-column prop="username" label="用户" min-width="140" />
            <el-table-column prop="name" label="姓名" min-width="120" />
            <el-table-column prop="email" label="邮箱" min-width="180" />
            <el-table-column label="渠道状态" min-width="260">
              <template #default="{ row }">
                <el-tag v-for="(delivery, channel) in row.channels" :key="channel" effect="plain">
                  {{ channel === 'in_app' ? '站内信' : '邮件' }}: {{ delivery?.status || '未创建' }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
          <el-pagination
            v-model:current-page="reportPage"
            v-model:page-size="reportPageSize"
            :total="reportRecipients.total || 0"
            :page-sizes="[20, 50, 100]"
            layout="total, sizes, prev, pager, next"
            @current-change="loadReport"
            @size-change="changeReportPageSize"
          />
        </div>
      </CrudDrawer>
    </template>
  </CrudPage>
</template>

<style scoped>
.campaign-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.campaign-preview {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  border-top: 1px solid var(--border-color);
  padding-top: 14px;
}

.campaign-audience__all {
  margin-bottom: 18px;
}

.campaign-report,
.campaign-report__summary {
  display: grid;
  gap: 12px;
}

.campaign-report__summary {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.campaign-report__summary article {
  display: grid;
  gap: 4px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 12px;
}

.campaign-report__summary span {
  color: var(--muted-text);
  font-size: 12px;
}

.campaign-report__summary strong {
  font-size: 22px;
}

@media (max-width: 767px) {
  .campaign-form-grid,
  .campaign-report__summary {
    grid-template-columns: 1fr;
  }
}
</style>
