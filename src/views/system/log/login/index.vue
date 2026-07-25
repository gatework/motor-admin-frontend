<script setup>
import { computed, onMounted, ref } from 'vue'

import { getLoginLog, getLoginLogTrend, listLoginLogs } from '@/api/system/logs'
import BaseEChart from '@/components/charts/BaseEChart.vue'
import CopyText from '@/components/common/CopyText.vue'
import CrudPage from '@/components/crud/CrudPage.vue'
import DetailDrawer from '@/components/crud/DetailDrawer.vue'
import { useCrud } from '@/composables/useCrud'
import { formatDateTime, statusTagType } from '@/utils/format'

defineOptions({ name: 'SystemLoginLogPage' })

const trendLoading = ref(false)
const trendError = ref(null)
const detailVisible = ref(false)
const detailLoading = ref(false)
const detailError = ref(null)
const detail = ref(null)
const detailId = ref(null)
const trendRows = ref([])
const trendDays = 14

const crud = useCrud({
  listApi: listLoginLogs,
  defaultQuery: { keyword: '', status: '', startTime: '', endTime: '' },
  sortMap: { loggedAt: 'started_at' }
})

const columns = [
  { prop: 'username', label: '用户名', minWidth: 140 },
  { prop: 'ip', label: 'IP', minWidth: 140, copyable: true },
  { prop: 'status', label: '状态', width: 90, slot: 'status' },
  { prop: 'failureReason', label: '失败原因', minWidth: 180 },
  { prop: 'loggedAt', label: '登录时间', minWidth: 180, slot: 'loggedAt', sortable: true }
]

const mobileFields = [
  { prop: 'ip', label: 'IP' },
  { prop: 'status', label: '状态', slot: 'status' },
  { prop: 'failureReason', label: '失败原因' },
  { prop: 'loggedAt', label: '登录时间', slot: 'loggedAt' }
]

const searchFields = [
  { key: 'keyword', label: '关键字', props: { placeholder: '用户名/IP' } },
  {
    key: 'status',
    label: '状态',
    type: 'select',
    options: [
      { label: '成功', value: 'success' },
      { label: '失败', value: 'failure' }
    ]
  },
  {
    key: 'timeRange',
    label: '时间',
    type: 'dateRange',
    rangeKeys: ['startTime', 'endTime']
  }
]

const rowActions = [
  {
    key: 'detail',
    label: '详情',
    operation: 'view',
    icon: 'View',
    onClick: openDetail
  }
]

const trendOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  legend: { top: 0, data: ['成功', '失败'] },
  grid: { left: 24, right: 16, top: 42, bottom: 24, containLabel: true },
  xAxis: { type: 'category', data: trendRows.value.map((item) => item.date) },
  yAxis: { type: 'value', minInterval: 1 },
  series: [
    { name: '成功', type: 'line', smooth: true, data: trendRows.value.map((item) => item.success) },
    { name: '失败', type: 'line', smooth: true, data: trendRows.value.map((item) => item.failure) }
  ]
}))

async function loadTrend() {
  trendLoading.value = true
  trendError.value = null
  try {
    const rows = await getLoginLogTrend({ days: trendDays })
    trendRows.value = Array.isArray(rows) ? rows : []
  } catch (error) {
    trendError.value = error
  } finally {
    trendLoading.value = false
  }
}

async function loadDetail() {
  if (!detailId.value) return
  detailLoading.value = true
  detailError.value = null
  detail.value = null
  try {
    detail.value = await getLoginLog(detailId.value)
  } catch (error) {
    detailError.value = error
  } finally {
    detailLoading.value = false
  }
}

async function openDetail(row) {
  detailId.value = row.id
  detailVisible.value = true
  await loadDetail()
}

onMounted(() => {
  loadTrend()
  crud.loadData()
})
</script>

<template>
  <CrudPage
    title="登录日志"
    description="查询登录成功与失败记录"
    :crud="crud"
    :columns="columns"
    :search-fields="searchFields"
    :row-actions="rowActions"
    action-column-width="90"
    table-title="登录日志列表"
    table-key="system-login-logs"
    :mobile-title="'username'"
    :mobile-subtitle="(row) => formatDateTime(row.loggedAt)"
    :mobile-fields="mobileFields"
  >
    <template #before>
      <el-card shadow="never" class="login-trend-card">
        <template #header>
          <div class="trend-card__header">
            <span>近 {{ trendDays }} 天登录趋势</span>
            <el-button :loading="trendLoading" @click="loadTrend">刷新趋势</el-button>
          </div>
        </template>
        <el-alert
          v-if="trendError"
          class="login-trend-card__error"
          type="error"
          :closable="false"
          show-icon
        >
          <template #title>登录趋势加载失败</template>
          <el-button link type="primary" :loading="trendLoading" @click="loadTrend">重试</el-button>
        </el-alert>
        <BaseEChart
          v-if="trendLoading || trendRows.length"
          :option="trendOption"
          :loading="trendLoading"
        />
        <el-empty v-else description="暂无近 14 天登录数据" :image-size="80" />
      </el-card>
    </template>
    <template #status="{ row }">
      <el-tag :type="statusTagType(row.status)">
        {{ row.status === 'success' ? '成功' : '失败' }}
      </el-tag>
    </template>
    <template #loggedAt="{ row }">
      {{ formatDateTime(row.loggedAt) }}
    </template>
    <template #after>
      <DetailDrawer
        v-model="detailVisible"
        title="登录日志详情"
        size="680px"
        :loading="detailLoading"
        :error="detailError"
        @reload="loadDetail"
      >
        <el-descriptions v-if="detail" :column="1" border>
          <el-descriptions-item label="用户名">{{ detail.username || '-' }}</el-descriptions-item>
          <el-descriptions-item label="IP"><CopyText :value="detail.ip" /></el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="statusTagType(detail.status)">
              {{ detail.status === 'success' ? '成功' : '失败' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="失败原因">{{
            detail.failureReason || '-'
          }}</el-descriptions-item>
          <el-descriptions-item label="登录时间">{{
            formatDateTime(detail.loggedAt)
          }}</el-descriptions-item>
          <el-descriptions-item label="User-Agent"
            ><CopyText :value="detail.userAgent"
          /></el-descriptions-item>
        </el-descriptions>
        <el-empty v-else description="暂无日志详情" :image-size="80" />
      </DetailDrawer>
    </template>
  </CrudPage>
</template>

<style scoped>
.login-trend-card {
  margin-bottom: 12px;
  border-radius: var(--radius-md);
  box-shadow: var(--surface-shadow);
}

.trend-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.login-trend-card__error {
  margin-bottom: 12px;
}
</style>
