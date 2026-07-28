<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, onMounted, ref } from 'vue'

import { clearCacheGroup, getCacheOverview } from '@/api/system/caches'
import PageContainer from '@/components/common/PageContainer.vue'
import { useOperationAccess } from '@/composables/useOperationAccess'

defineOptions({ name: 'SystemCachePage' })

const operationAccess = useOperationAccess()
const loading = ref(false)
const clearingKey = ref('')
const overview = ref({ groups: [] })
const metrics = computed(() => [
  { label: 'Redis 版本', value: overview.value.redisVersion || '-' },
  { label: '内存占用', value: overview.value.usedMemoryHuman || '-' },
  { label: '连接客户端', value: overview.value.connectedClients ?? '-' },
  { label: '当前数据库键', value: overview.value.totalKeys ?? '-' }
])

async function load() {
  loading.value = true
  try {
    overview.value = await getCacheOverview()
  } finally {
    loading.value = false
  }
}

async function clearGroup(group) {
  await ElMessageBox.confirm(
    `将清理“${group.name}”中的 ${group.entries} 条记录。${group.description}，操作会立即生效。`,
    '确认清理缓存',
    {
      type: 'warning',
      confirmButtonText: '确认清理',
      cancelButtonText: '取消'
    }
  )
  clearingKey.value = group.key
  try {
    const result = await clearCacheGroup(group.key)
    ElMessage.success(`已清理 ${result.deleted || 0} 条缓存记录`)
    await load()
  } finally {
    clearingKey.value = ''
  }
}

onMounted(load)
</script>

<template>
  <PageContainer
    title="缓存管理"
    description="查看 Redis 运行状态并按受控业务命名空间清理缓存，不展示缓存正文或凭据"
    :loading="loading"
  >
    <div class="cache-page__metrics">
      <article v-for="metric in metrics" :key="metric.label" class="cache-page__metric">
        <span>{{ metric.label }}</span>
        <strong>{{ metric.value }}</strong>
      </article>
    </div>

    <el-alert
      title="在线用户投影只能从用户管理的在线列表维护；清理验证码或限流计数会立即使现有记录失效。"
      type="info"
      :closable="false"
      show-icon
    />

    <el-table :data="overview.groups || []" class="cache-page__table">
      <el-table-column prop="name" label="缓存分组" min-width="150" />
      <el-table-column prop="description" label="用途" min-width="300" />
      <el-table-column prop="entries" label="记录数" width="110" align="right" />
      <el-table-column label="维护方式" width="140">
        <template #default="{ row }">
          <el-tag :type="row.clearable ? 'warning' : 'info'" effect="plain">
            {{ row.clearable ? '允许清理' : '业务内维护' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
          <el-button
            v-if="row.clearable && operationAccess.can('clear')"
            type="danger"
            link
            :loading="clearingKey === row.key"
            @click="clearGroup(row)"
          >
            清理
          </el-button>
          <span v-else class="cache-page__muted">—</span>
        </template>
      </el-table-column>
    </el-table>
  </PageContainer>
</template>

<style scoped>
.cache-page__metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.cache-page__metric {
  display: grid;
  gap: 8px;
  padding: 16px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: linear-gradient(145deg, var(--card-bg), var(--page-bg));
}

.cache-page__metric span,
.cache-page__muted {
  color: var(--muted-text);
}

.cache-page__metric strong {
  color: var(--text-color);
  font-size: 22px;
  font-variant-numeric: tabular-nums;
}

.cache-page__table {
  margin-top: 16px;
}

@media (max-width: 900px) {
  .cache-page__metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .cache-page__metrics {
    grid-template-columns: 1fr;
  }
}
</style>
