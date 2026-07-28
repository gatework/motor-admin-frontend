<script setup>
import { onMounted, reactive, ref } from 'vue'

import { getLog, listLogs } from '@/api/system/logs'
import PageContainer from '@/components/common/PageContainer.vue'
import { formatDateTime } from '@/utils/format'

defineOptions({ name: 'SystemLogPage' })

const loading = ref(false)
const rows = ref([])
const total = ref(0)
const detail = ref(null)
const detailVisible = ref(false)
const query = reactive({
  page: 1,
  pageSize: 20,
  logType: '',
  authorizationResult: '',
  keyword: ''
})

async function load() {
  loading.value = true
  try {
    const result = await listLogs(query)
    rows.value = result.items || []
    total.value = result.total || 0
  } finally {
    loading.value = false
  }
}

async function show(row) {
  detail.value = await getLog(row.id)
  detailVisible.value = true
}

onMounted(load)
</script>

<template>
  <PageContainer
    title="系统日志"
    description="normal 与 exception 统一存储，异常包含完整堆栈及 HTTP 上下文"
  >
    <div class="log-page__filters">
      <el-input
        v-model="query.keyword"
        clearable
        placeholder="traceId、路径、用户或异常"
        @keyup.enter="load"
      />
      <el-select v-model="query.logType" clearable placeholder="全部类型" @change="load">
        <el-option label="正常" value="normal" />
        <el-option label="异常" value="exception" />
      </el-select>
      <el-select
        v-model="query.authorizationResult"
        clearable
        placeholder="全部授权结果"
        @change="load"
      >
        <el-option label="允许" value="allowed" />
        <el-option label="拒绝" value="denied" />
        <el-option label="未检查" value="not_checked" />
      </el-select>
      <el-button type="primary" @click="load">查询</el-button>
    </div>
    <el-table v-loading="loading" :data="rows" @row-click="show">
      <el-table-column prop="logType" label="类型" width="100">
        <template #default="{ row }">
          <el-tag :type="row.logType === 'exception' ? 'danger' : 'success'">{{
            row.logType
          }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="requestMethod" label="方法" width="90" />
      <el-table-column prop="path" label="路径" min-width="240" show-overflow-tooltip />
      <el-table-column prop="responseStatus" label="状态" width="90" />
      <el-table-column prop="durationMs" label="耗时(ms)" width="100" />
      <el-table-column prop="username" label="用户" width="130" />
      <el-table-column label="授权" width="100">
        <template #default="{ row }">
          <el-tag
            :type="row.authorizationDecision?.result === 'denied' ? 'danger' : 'info'"
            effect="plain"
          >
            {{ row.authorizationDecision?.result || 'not_checked' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="时间" width="180">
        <template #default="{ row }">{{ formatDateTime(row.occurredAt) }}</template>
      </el-table-column>
    </el-table>
    <el-pagination
      v-model:current-page="query.page"
      v-model:page-size="query.pageSize"
      :total="total"
      layout="total, sizes, prev, pager, next"
      @current-change="load"
      @size-change="load"
    />

    <el-drawer v-model="detailVisible" title="日志详情" size="70%">
      <el-descriptions v-if="detail" :column="2" border>
        <el-descriptions-item label="traceId">{{ detail.traceId }}</el-descriptions-item>
        <el-descriptions-item label="类型">{{ detail.logType }}</el-descriptions-item>
        <el-descriptions-item label="授权决策" :span="2">
          <pre>{{ JSON.stringify(detail.authorizationDecision, null, 2) }}</pre>
        </el-descriptions-item>
        <el-descriptions-item label="URL" :span="2">{{ detail.url }}</el-descriptions-item>
        <el-descriptions-item label="请求头" :span="2">
          <pre>{{ JSON.stringify(detail.requestHeaders, null, 2) }}</pre>
        </el-descriptions-item>
        <el-descriptions-item label="请求体" :span="2">
          <pre>{{ detail.requestBody || '-' }}</pre>
        </el-descriptions-item>
        <el-descriptions-item label="响应头" :span="2">
          <pre>{{ JSON.stringify(detail.responseHeaders, null, 2) }}</pre>
        </el-descriptions-item>
        <el-descriptions-item label="响应体" :span="2">
          <pre>{{ detail.responseBody || '-' }}</pre>
        </el-descriptions-item>
        <el-descriptions-item v-if="detail.exceptionMessage" label="异常" :span="2"
          >{{ detail.exceptionClass }}: {{ detail.exceptionMessage }}</el-descriptions-item
        >
        <el-descriptions-item v-if="detail.exceptionBacktrace" label="完整堆栈" :span="2">
          <pre>{{ detail.exceptionBacktrace }}</pre>
        </el-descriptions-item>
      </el-descriptions>
    </el-drawer>
  </PageContainer>
</template>

<style scoped>
.log-page__filters {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) 160px 160px auto;
  gap: 10px;
  margin-bottom: 16px;
}

pre {
  max-height: 360px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
