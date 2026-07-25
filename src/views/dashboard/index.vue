<script setup>
import { computed, onMounted, ref } from 'vue'

import { getLoginTrend, getOperationTrend, getSummary, getSystemStatus } from '@/api/dashboard'
import BaseEChart from '@/components/charts/BaseEChart.vue'
import PageContainer from '@/components/common/PageContainer.vue'
import { useSettingsStore } from '@/stores/settings'

defineOptions({ name: 'DashboardPage' })

const loading = ref(false)
const summary = ref({})
const loginTrend = ref([])
const operationTrend = ref([])
const systemStatus = ref({})
const loadError = ref('')
const settings = useSettingsStore()

const statusLabels = {
  railsEnv: '运行环境',
  rubyVersion: 'Ruby',
  railsVersion: 'Rails',
  database: '数据库',
  cache: '缓存',
  cacheAdapter: '缓存适配器',
  queue: '消息队列',
  storage: '文件存储',
  mail: '邮件通道'
}

const cards = computed(() => [
  { label: '用户数', value: summary.value.users || 0, icon: 'User', tone: 'blue' },
  { label: '角色数', value: summary.value.roles || 0, icon: 'Avatar', tone: 'violet' },
  {
    label: '部门数',
    value: summary.value.departments || 0,
    icon: 'OfficeBuilding',
    tone: 'cyan'
  },
  { label: '今日登录', value: summary.value.todayLogins || 0, icon: 'DataLine', tone: 'green' }
])

const chartPalette = computed(() =>
  settings.isDark
    ? {
        axis: '#98a2b3',
        line: '#344054',
        split: '#27364a',
        tooltip: '#f2f4f7',
        tooltipText: '#182230',
        pointBorder: '#182230'
      }
    : {
        axis: '#667085',
        line: '#dfe3ea',
        split: '#eef1f5',
        tooltip: '#182230',
        tooltipText: '#ffffff',
        pointBorder: '#ffffff'
      }
)

function lineOption(name, rows, color, areaColor) {
  const palette = chartPalette.value
  return {
    color: [color],
    tooltip: {
      trigger: 'axis',
      backgroundColor: palette.tooltip,
      borderWidth: 0,
      textStyle: { color: palette.tooltipText }
    },
    grid: { left: 20, right: 18, top: 26, bottom: 18, containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: rows.map((item) => item.date),
      axisLine: { lineStyle: { color: palette.line } },
      axisTick: { show: false },
      axisLabel: { color: palette.axis }
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: palette.axis },
      splitLine: { lineStyle: { color: palette.split } }
    },
    series: [
      {
        name,
        type: 'line',
        smooth: 0.35,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 2.2, color },
        itemStyle: { color, borderColor: palette.pointBorder, borderWidth: 2 },
        areaStyle: { color: areaColor, opacity: 0.4 },
        data: rows.map((item) => item.value)
      }
    ]
  }
}

const loginOption = computed(() =>
  lineOption('登录次数', loginTrend.value, '#6172f3', 'rgba(97, 114, 243, 0.18)')
)
const operationOption = computed(() =>
  lineOption('操作次数', operationTrend.value, '#12a594', 'rgba(18, 165, 148, 0.16)')
)

async function loadData() {
  loading.value = true
  loadError.value = ''
  try {
    const [summaryData, loginData, operationData, statusData] = await Promise.all([
      getSummary(),
      getLoginTrend(),
      getOperationTrend(),
      getSystemStatus()
    ])
    summary.value = summaryData || {}
    loginTrend.value = loginData || []
    operationTrend.value = operationData || []
    systemStatus.value = statusData || {}
  } catch (error) {
    loadError.value = error?.message || '仪表盘加载失败，请重试'
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <PageContainer title="仪表盘" description="后台运行概览" :loading="loading" :card="false">
    <el-alert
      v-if="loadError"
      class="dashboard-error"
      type="error"
      :closable="false"
      show-icon
      :title="loadError"
    >
      <template #default
        ><el-button link type="primary" :loading="loading" @click="loadData"
          >重新加载</el-button
        ></template
      >
    </el-alert>
    <el-row :gutter="16">
      <el-col v-for="card in cards" :key="card.label" :xs="24" :sm="12" :lg="6">
        <div :class="['summary-card', `summary-card--${card.tone}`]">
          <div class="summary-card__icon">
            <el-icon><component :is="card.icon" /></el-icon>
          </div>
          <div>
            <div class="summary-card__label">{{ card.label }}</div>
            <div class="summary-card__value">{{ card.value }}</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="dashboard-row">
      <el-col :xs="24" :lg="12">
        <el-card shadow="never" class="dashboard-panel" header="登录趋势">
          <BaseEChart :option="loginOption" />
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="12">
        <el-card shadow="never" class="dashboard-panel" header="操作趋势">
          <BaseEChart :option="operationOption" />
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="dashboard-panel dashboard-row" header="系统状态">
      <el-descriptions :column="4" border>
        <el-descriptions-item
          v-for="(value, key) in systemStatus"
          :key="key"
          :label="statusLabels[key] || key"
        >
          <el-tag v-if="value === 'ok'" type="success">正常</el-tag>
          <el-tag v-else-if="value === 'error'" type="danger">异常</el-tag>
          <template v-else>{{ value }}</template>
        </el-descriptions-item>
      </el-descriptions>
    </el-card>
  </PageContainer>
</template>

<style scoped>
.summary-card {
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 104px;
  margin-bottom: 18px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 20px;
  background: var(--card-bg);
  box-shadow: var(--surface-shadow);
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease;
}

.summary-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--surface-shadow-hover);
}

.summary-card__icon {
  display: grid;
  width: 46px;
  height: 46px;
  place-items: center;
  border-radius: 12px;
  background: var(--summary-soft, var(--primary-soft-bg));
  color: var(--summary-color, var(--primary-color));
  font-size: 22px;
}

.summary-card--blue {
  --summary-color: #4f6bed;
  --summary-soft: color-mix(in srgb, #4f6bed 12%, var(--card-bg));
}

.summary-card--violet {
  --summary-color: #8b5cf6;
  --summary-soft: color-mix(in srgb, #8b5cf6 12%, var(--card-bg));
}

.summary-card--cyan {
  --summary-color: #0891b2;
  --summary-soft: color-mix(in srgb, #0891b2 12%, var(--card-bg));
}

.summary-card--green {
  --summary-color: #0f9f76;
  --summary-soft: color-mix(in srgb, #0f9f76 12%, var(--card-bg));
}

.summary-card__label {
  color: var(--muted-text);
}

.summary-card__value {
  margin-top: 5px;
  color: var(--text-color);
  font-size: 28px;
  font-weight: 750;
  letter-spacing: -0.025em;
}

.dashboard-row {
  margin-top: 16px;
}

.dashboard-panel {
  border-radius: var(--radius-md);
  box-shadow: var(--surface-shadow);
}

.dashboard-panel :deep(.el-card__header) {
  padding: 16px 18px;
  border-bottom-color: var(--border-color);
  font-weight: 650;
}

.dashboard-panel :deep(.el-card__body) {
  padding: 18px;
}

.dashboard-error {
  margin-bottom: 16px;
}
</style>
