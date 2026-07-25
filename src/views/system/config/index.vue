<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, onMounted, ref } from 'vue'

import {
  getConfig,
  getNotificationOverview,
  getNotificationTest,
  getSecurityOverview,
  listConfigs,
  sendTestEmail,
  sendTestWebhook,
  upsertConfig
} from '@/api/system/configs'
import PageContainer from '@/components/common/PageContainer.vue'
import OperationButton from '@/components/common/OperationButton.vue'
import DataTable from '@/components/crud/DataTable.vue'
import CrudDrawer from '@/components/crud/CrudDrawer.vue'
import { useOperationAccess } from '@/composables/useOperationAccess'
import { formatDateTime } from '@/utils/format'
import {
  groupConfigs,
  isEmailTestConfig,
  isWebhookTestConfig
} from '@/views/system/config/configForm'
import ConfigOverview from '@/views/system/config/components/ConfigOverview.vue'
import ConfigSchemaForm from '@/views/system/config/components/ConfigSchemaForm.vue'
import EmailTestPanel from '@/views/system/config/components/EmailTestPanel.vue'
import WebhookTestPanel from '@/views/system/config/components/WebhookTestPanel.vue'
import InfrastructurePanel from '@/views/system/config/components/InfrastructurePanel.vue'

defineOptions({ name: 'SystemConfigPage' })

const operationAccess = useOperationAccess()
const schemaFormRef = ref()
const loading = ref(false)
const overviewLoading = ref(false)
const editorLoading = ref(false)
const saving = ref(false)
const testing = ref(false)
const configs = ref([])
const activeKey = ref('')
const activeConfig = ref(null)
const editorVisible = ref(false)
const editorDirty = ref(false)
const searchKeyword = ref('')
const categoryFilter = ref('')
const securityOverview = ref(null)
const notificationOverview = ref(null)
const listError = ref('')
const overviewError = ref('')
const editorError = ref('')

const groups = computed(() => groupConfigs(configs.value))
const canViewConfig = computed(() => operationAccess.can('view'))
const canUpdateConfig = computed(() => operationAccess.can('update_settings'))
const canTestConfig = computed(() =>
  operationAccess.canAny(['test_email', 'test_webhook'])
)
const canOpenConfig = computed(
  () => canViewConfig.value || canUpdateConfig.value || canTestConfig.value
)
const editorTitle = computed(() =>
  activeConfig.value?.label ? `编辑配置 - ${activeConfig.value.label}` : '编辑配置'
)
const categoryMap = computed(() => {
  const result = new Map()
  groups.value.forEach((group) => {
    group.items.forEach((item) => {
      result.set(item.key, group)
    })
  })
  return result
})
const categoryOptions = computed(() =>
  groups.value.map((group) => ({ label: group.label, value: group.key }))
)
const tableRows = computed(() =>
  configs.value.map((config) => {
    const category = categoryMap.value.get(config.key)
    return {
      ...config,
      categoryKey: category?.key || 'other',
      categoryLabel: category?.label || '其他配置',
      fieldCount: config.fields?.length || 0
    }
  })
)
const filteredRows = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase()
  return tableRows.value.filter((row) => {
    const matchesKeyword =
      !keyword ||
      [row.key, row.label, row.description, row.categoryLabel].some((value) =>
        String(value || '')
          .toLowerCase()
          .includes(keyword)
      )
    const matchesCategory = !categoryFilter.value || row.categoryKey === categoryFilter.value
    return matchesKeyword && matchesCategory
  })
})

const columns = [
  { prop: 'label', label: '配置项', minWidth: 180, hideable: false },
  { prop: 'key', label: '配置 Key', minWidth: 220, copyable: true },
  { prop: 'categoryLabel', label: '分组', minWidth: 130, slot: 'category' },
  { prop: 'configured', label: '状态', width: 100, slot: 'configured' },
  { prop: 'fieldCount', label: '字段数', width: 90 },
  {
    prop: 'updatedAt',
    label: '更新时间',
    minWidth: 170,
    formatter: (row) => formatDateTime(row.updatedAt)
  }
]

function messageFor(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback
}

async function loadConfigs() {
  if (!canViewConfig.value) return false
  loading.value = true
  listError.value = ''
  try {
    configs.value = await listConfigs()
    return true
  } catch (error) {
    listError.value = messageFor(error, '配置列表加载失败')
    return false
  } finally {
    loading.value = false
  }
}

async function loadOverview() {
  if (!canViewConfig.value) return false
  overviewLoading.value = true
  overviewError.value = ''
  try {
    securityOverview.value = await getSecurityOverview()
    notificationOverview.value = await getNotificationOverview()
    return true
  } catch (error) {
    overviewError.value = messageFor(error, '配置概览加载失败')
    return false
  } finally {
    overviewLoading.value = false
  }
}

async function refreshPage() {
  await loadConfigs()
  await loadOverview()
}

async function ensureCanLeave() {
  if (!schemaFormRef.value?.hasUnsavedChanges?.()) return true
  try {
    await ElMessageBox.confirm('当前配置存在未保存变更，确定放弃并继续？', '未保存变更', {
      type: 'warning',
      confirmButtonText: '放弃变更',
      cancelButtonText: '继续编辑'
    })
    return true
  } catch {
    return false
  }
}

async function loadEditor(key) {
  activeKey.value = key
  activeConfig.value = null
  editorError.value = ''
  editorDirty.value = false
  editorLoading.value = true
  try {
    activeConfig.value = await getConfig(key)
  } catch (error) {
    editorError.value = messageFor(error, '配置详情加载失败')
  } finally {
    editorLoading.value = false
  }
}

async function openEditor(row) {
  if (editorVisible.value && !(await ensureCanLeave())) return
  editorVisible.value = true
  await loadEditor(row.key)
}

async function retryEditor() {
  if (activeKey.value) await loadEditor(activeKey.value)
}

function resetEditor() {
  activeKey.value = ''
  activeConfig.value = null
  editorError.value = ''
  editorDirty.value = false
}

async function saveConfig() {
  if (!activeConfig.value || !schemaFormRef.value) return false
  const payload = await schemaFormRef.value.validateAndBuildPayload()
  saving.value = true
  try {
    activeConfig.value = await upsertConfig(
      activeConfig.value.key,
      payload,
      activeConfig.value.revision
    )
    editorDirty.value = false
    ElMessage.success('保存成功')
    await loadConfigs()
    await loadOverview()
    return true
  } finally {
    saving.value = false
  }
}

async function ensureSavedBeforeTesting() {
  if (!editorDirty.value) return true
  try {
    await ElMessageBox.confirm('测试仅使用已保存的配置，是否先保存当前修改？', '保存后测试', {
      type: 'warning',
      confirmButtonText: '保存并测试',
      cancelButtonText: '继续编辑'
    })
    return await saveConfig()
  } catch {
    return false
  }
}

async function testEmail(email) {
  if (!(await ensureSavedBeforeTesting())) return
  testing.value = true
  try {
    const result = await sendTestEmail(email)
    const delivery = await waitForDelivery(result.deliveryId)
    if (delivery.status !== 'delivered')
      throw new Error(delivery.errorMessage || '测试邮件投递失败')
    ElMessage.success('测试邮件已成功投递')
    await loadOverview()
  } finally {
    testing.value = false
  }
}

async function testWebhook() {
  if (!(await ensureSavedBeforeTesting())) return
  testing.value = true
  try {
    const result = await sendTestWebhook()
    const delivery = await waitForDelivery(result.deliveryId)
    if (delivery.status !== 'delivered')
      throw new Error(delivery.errorMessage || 'Webhook 投递失败')
    ElMessage.success('Webhook 已成功投递')
    await loadOverview()
  } finally {
    testing.value = false
  }
}

async function waitForDelivery(id) {
  for (let attempt = 0; attempt < 15; attempt += 1) {
    const delivery = await getNotificationTest(id)
    if (['delivered', 'failed', 'skipped'].includes(delivery.status)) return delivery
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  throw new Error('投递验证超时，请稍后在投递记录中查看结果')
}

onMounted(() => {
  if (canViewConfig.value) refreshPage()
})
</script>

<template>
  <PageContainer
    title="配置中心"
    description="以列表查看配置状态，使用右侧抽屉编辑加密运行时配置"
    :card="false"
  >
    <InfrastructurePanel v-if="operationAccess.can('view_infrastructure')" />
    <ConfigOverview
      :security-overview="securityOverview"
      :notification-overview="notificationOverview"
      :loading="overviewLoading"
      :error="overviewError"
      @retry="loadOverview"
    />

    <section class="config-list">
      <div class="config-list__filters">
        <el-input v-model="searchKeyword" clearable placeholder="搜索配置项、Key、描述" />
        <el-select v-model="categoryFilter" clearable placeholder="全部分组">
          <el-option
            v-for="category in categoryOptions"
            :key="category.value"
            :label="category.label"
            :value="category.value"
          />
        </el-select>
      </div>

      <DataTable
        :columns="columns"
        :data="filteredRows"
        :loading="loading"
        :error="listError"
        :pagination="false"
        table-key="system-configs"
        row-key="key"
        table-title="配置项列表"
        :show-index="false"
        action-column-width="110"
        mobile-title="label"
        mobile-subtitle="key"
        :mobile-fields="[
          { prop: 'categoryLabel', label: '分组', slot: 'category' },
          { prop: 'configured', label: '状态', slot: 'configured' },
          { prop: 'fieldCount', label: '字段数' },
          {
            prop: 'updatedAt',
            label: '更新时间',
            formatter: (row) => formatDateTime(row.updatedAt)
          }
        ]"
        @reload="refreshPage"
      >
        <template #title>配置项列表</template>
        <template #category="{ row }">
          <el-tag effect="plain">{{ row.categoryLabel }}</el-tag>
        </template>
        <template #configured="{ row }">
          <el-tag :type="row.configured ? 'success' : 'info'" effect="plain">
            {{ row.configured ? '已配置' : '未配置' }}
          </el-tag>
        </template>
        <template #actions="{ row }">
          <OperationButton
            v-if="canOpenConfig"
            operation="view"
            link
            type="primary"
            @click="openEditor(row)"
          >
            {{ canUpdateConfig ? '编辑' : canTestConfig ? '查看与测试' : '查看' }}
          </OperationButton>
        </template>
        <template #mobile-actions="{ row }">
          <OperationButton
            v-if="canOpenConfig"
            operation="view"
            link
            type="primary"
            @click="openEditor(row)"
          >
            {{ canUpdateConfig ? '编辑' : canTestConfig ? '查看与测试' : '查看' }}
          </OperationButton>
        </template>
      </DataTable>
    </section>

    <CrudDrawer
      v-model="editorVisible"
      :title="editorTitle"
      :loading="saving"
      :dirty="editorDirty"
      :submit-disabled="!canUpdateConfig || editorLoading"
      :show-footer="canUpdateConfig"
      size="760px"
      @close="resetEditor"
      @submit="saveConfig"
    >
      <el-skeleton v-if="editorLoading" animated :rows="8" />
      <el-result
        v-else-if="editorError"
        icon="error"
        title="配置详情加载失败"
        :sub-title="editorError"
      >
        <template #extra>
          <el-button type="primary" @click="retryEditor">重试</el-button>
        </template>
      </el-result>
      <template v-else-if="activeConfig">
        <div class="config-editor__header">
          <div>
            <h3>{{ activeConfig.label }}</h3>
            <p>{{ activeConfig.description || '暂无描述' }}</p>
          </div>
          <el-tag :type="activeConfig.configured ? 'success' : 'info'" effect="plain">
            {{ activeConfig.configured ? '已配置' : '未配置' }}
          </el-tag>
        </div>
        <ConfigSchemaForm
          ref="schemaFormRef"
          :config="activeConfig"
          :readonly="!canUpdateConfig"
          @dirty-change="editorDirty = $event"
        />
        <EmailTestPanel
          v-if="canTestConfig && isEmailTestConfig(activeConfig)"
          :loading="testing"
          :disabled="saving || editorLoading"
          @send="testEmail"
        />
        <WebhookTestPanel
          v-if="canTestConfig && isWebhookTestConfig(activeConfig)"
          :loading="testing"
          :disabled="saving || editorLoading"
          @send="testWebhook"
        />
      </template>
      <el-empty v-else description="请选择配置项" />
    </CrudDrawer>
  </PageContainer>
</template>

<style scoped>
.config-list {
  display: grid;
  gap: 12px;
}

.config-list__filters {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) 220px;
  gap: 12px;
}

.config-editor__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.config-editor__header h3,
.config-editor__header p {
  margin: 0;
}

.config-editor__header p {
  margin-top: 4px;
  color: var(--muted-text);
}

@media (max-width: 767px) {
  .config-list__filters {
    grid-template-columns: 1fr;
  }

  .config-editor__header {
    flex-direction: column;
  }
}
</style>
