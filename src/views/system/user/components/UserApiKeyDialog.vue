<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, ref, watch } from 'vue'

import { freezeUserApiKey, listUserApiKeys, revokeUserApiKey } from '@/api/system/sessions'
import CopyText from '@/components/common/CopyText.vue'
import OperationButton from '@/components/common/OperationButton.vue'
import { useOperationAccess } from '@/composables/useOperationAccess'
import { formatDateTime } from '@/utils/format'
import { apiKeyStatusMeta } from '@/views/account/apiKeyState'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  user: { type: Object, default: null },
  readonly: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue', 'changed'])
const loading = ref(false)
const error = ref('')
const items = ref([])
const operatingKey = ref('')
const operationAccess = useOperationAccess('system:user')
let loadSequence = 0

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})
const title = computed(() => `API 密钥处置 - ${props.user?.username || '-'}`)

function operationKey(action, item) {
  return `${action}:${item.id}`
}

async function load() {
  if (!props.user?.id) {
    items.value = []
    return
  }
  const currentRequest = ++loadSequence
  loading.value = true
  error.value = ''
  try {
    const result = await listUserApiKeys(props.user.id)
    if (currentRequest === loadSequence) items.value = result || []
  } catch (reason) {
    if (currentRequest === loadSequence) {
      error.value = reason?.response?.data?.message || reason?.message || 'API 密钥加载失败'
    }
  } finally {
    if (currentRequest === loadSequence) loading.value = false
  }
}

async function runOperation(action, item, request) {
  if (props.readonly) return
  operatingKey.value = operationKey(action, item)
  try {
    await request()
    ElMessage.success(action === 'freeze' ? '密钥已冻结' : '密钥已撤销')
    await load()
    emit('changed')
  } finally {
    operatingKey.value = ''
  }
}

async function freeze(item) {
  try {
    await ElMessageBox.confirm(`确定冻结密钥 ${item.name}？`, '冻结 API 密钥', {
      type: 'warning'
    })
  } catch {
    return
  }
  await runOperation('freeze', item, () => freezeUserApiKey(props.user.id, item.id))
}

async function revoke(item) {
  try {
    await ElMessageBox.confirm(`永久撤销密钥 ${item.name}？`, '撤销 API 密钥', { type: 'error' })
  } catch {
    return
  }
  await runOperation('revoke', item, () => revokeUserApiKey(props.user.id, item.id))
}

watch(
  [() => props.modelValue, () => props.user?.id],
  ([isVisible]) => {
    if (isVisible) load()
  },
  { immediate: true }
)
</script>

<template>
  <el-dialog v-model="visible" :title="title" width="min(820px, 94vw)" destroy-on-close>
    <el-alert
      v-if="readonly"
      class="api-key-dialog__alert"
      type="warning"
      :closable="false"
      show-icon
      title="身份代入期间只能查看，不可冻结或撤销密钥。"
    />
    <el-alert
      v-if="error"
      class="api-key-dialog__alert"
      type="error"
      :closable="false"
      show-icon
      :title="error"
    >
      <template #default>
        <el-button link type="primary" :disabled="loading" @click="load">重试</el-button>
      </template>
    </el-alert>
    <el-skeleton v-if="loading && !items.length" animated :rows="4" />
    <el-empty v-else-if="!items.length" description="该用户暂无 API 密钥" />
    <div v-else class="table-scroll-region">
      <el-table v-loading="loading" :data="items">
        <el-table-column prop="name" label="名称" min-width="140" />
        <el-table-column prop="prefix" label="前缀" min-width="150">
          <template #default="{ row }"><CopyText :value="row.prefix" /></template>
        </el-table-column>
        <el-table-column prop="expiresAt" label="到期时间" min-width="170">
          <template #default="{ row }">{{ formatDateTime(row.expiresAt) }}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="apiKeyStatusMeta(row.status).tagType">
              {{ apiKeyStatusMeta(row.status).label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          v-if="operationAccess.can('manage_api_keys')"
          label="操作"
          width="150"
          fixed="right"
        >
          <template #default="{ row }">
            <OperationButton
              operation="manage_api_keys"
              page-key="system:user"
              :row="row"
              link
              :disabled="
                readonly || Boolean(operatingKey)
              "
              :disabled-reason="readonly ? '身份代入期间只允许查看' : ''"
              :loading="operatingKey === operationKey('freeze', row)"
              @click="freeze(row)"
            >
              冻结
            </OperationButton>
            <OperationButton
              operation="manage_api_keys"
              page-key="system:user"
              :row="row"
              link
              type="danger"
              :disabled="readonly || Boolean(operatingKey)"
              :disabled-reason="readonly ? '身份代入期间只允许查看' : ''"
              :loading="operatingKey === operationKey('revoke', row)"
              @click="revoke(row)"
            >
              撤销
            </OperationButton>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </el-dialog>
</template>

<style scoped>
.api-key-dialog__alert {
  margin-bottom: 16px;
}
</style>
