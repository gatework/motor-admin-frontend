<script setup>
import dayjs from 'dayjs'
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, onMounted, reactive, ref } from 'vue'

import {
  createApiKey,
  freezeApiKey,
  listApiKeys,
  revokeApiKey,
  rotateApiKey,
  unfreezeApiKey
} from '@/api/account'
import CopyText from '@/components/common/CopyText.vue'
import { formatDateTime } from '@/utils/format'

defineProps({ readonly: { type: Boolean, default: false } })

const loading = ref(false)
const items = ref([])
const roleOptions = ref([])
const createVisible = ref(false)
const secretVisible = ref(false)
const revealedSecret = ref('')
const form = reactive({ name: '', activeRoleId: null, endpointKeys: [], expiresAt: '' })
const selectedRole = computed(() => roleOptions.value.find((item) => item.id === form.activeRoleId))

async function load() {
  loading.value = true
  try {
    const result = await listApiKeys()
    items.value = result.items
    roleOptions.value = result.roleOptions
  } finally {
    loading.value = false
  }
}

function openCreate() {
  Object.assign(form, {
    name: '',
    activeRoleId: roleOptions.value[0]?.id || null,
    endpointKeys: [],
    expiresAt: dayjs().add(90, 'day').format('YYYY-MM-DD')
  })
  createVisible.value = true
}

async function submitCreate() {
  if (!form.name || !form.activeRoleId || !form.endpointKeys.length)
    return ElMessage.warning('请填写名称、角色和权限范围')
  const result = await createApiKey({
    ...form,
    expiresAt: dayjs(form.expiresAt).endOf('day').toISOString()
  })
  reveal(result.apiKey)
  createVisible.value = false
  await load()
}

function reveal(secret) {
  revealedSecret.value = secret
  secretVisible.value = true
}

function closeSecret() {
  secretVisible.value = false
  revealedSecret.value = ''
}

async function freeze(item) {
  await ElMessageBox.confirm(`冻结密钥 ${item.name}？`, '冻结 API 密钥', { type: 'warning' })
  await freezeApiKey(item.id)
  await load()
}

async function unfreeze(item) {
  await unfreezeApiKey(item.id)
  ElMessage.success('密钥已解冻')
  await load()
}

async function rotate(item) {
  await ElMessageBox.confirm('轮换后旧密钥立即失效，新密钥仅展示一次。', '轮换 API 密钥', {
    type: 'warning'
  })
  const result = await rotateApiKey(item.id, { expiresAt: dayjs().add(90, 'day').toISOString() })
  reveal(result.apiKey)
  await load()
}

async function revoke(item) {
  await ElMessageBox.confirm(`永久撤销密钥 ${item.name}？此操作不可恢复。`, '撤销 API 密钥', {
    type: 'error'
  })
  await revokeApiKey(item.id)
  await load()
}

onMounted(load)
</script>

<template>
  <section class="api-keys">
    <header>
      <div>
        <h3>API 密钥</h3>
        <p>为自动化集成创建绑定角色与最小权限范围的个人密钥</p>
      </div>
      <el-button type="primary" :disabled="readonly" @click="openCreate">生成密钥</el-button>
    </header>
    <el-skeleton v-if="loading && !items.length" animated :rows="5" />
    <el-empty v-else-if="!items.length" description="暂无 API 密钥" />
    <div v-else class="key-list">
      <article v-for="item in items" :key="item.id" class="key-item">
        <div>
          <strong>{{ item.name }}</strong
          ><CopyText :value="item.prefix" /><small
            >{{ item.activeRole.name }} · {{ item.endpointKeys.length }} 项权限 · 到期
            {{ formatDateTime(item.expiresAt) }}</small
          ><small>最近使用 {{ formatDateTime(item.lastUsedAt) }}</small>
        </div>
        <el-tag
          :type="
            item.status === 'active' ? 'success' : item.status === 'frozen' ? 'warning' : 'info'
          "
          >{{ item.status }}</el-tag
        >
        <el-button v-if="item.status === 'active'" link :disabled="readonly" @click="freeze(item)"
          >冻结</el-button
        >
        <el-button
          v-if="item.status === 'frozen'"
          link
          type="primary"
          :disabled="readonly"
          @click="unfreeze(item)"
          >解冻</el-button
        >
        <el-button
          v-if="['active', 'frozen'].includes(item.status)"
          link
          :disabled="readonly"
          @click="rotate(item)"
          >轮换</el-button
        >
        <el-button
          v-if="!['revoked', 'expired'].includes(item.status)"
          link
          type="danger"
          :disabled="readonly"
          @click="revoke(item)"
          >撤销</el-button
        >
      </article>
    </div>

    <el-dialog v-model="createVisible" title="生成 API 密钥" width="min(620px, 94vw)">
      <el-form label-position="top">
        <el-form-item label="密钥名称"
          ><el-input v-model="form.name" maxlength="80"
        /></el-form-item>
        <el-form-item label="绑定角色"
          ><el-select v-model="form.activeRoleId" @change="form.endpointKeys = []"
            ><el-option
              v-for="role in roleOptions"
              :key="role.id"
              :label="role.name"
              :value="role.id" /></el-select
        ></el-form-item>
        <el-form-item label="权限范围"
          ><el-checkbox-group v-model="form.endpointKeys" class="scope-list"
            ><el-checkbox
              v-for="code in selectedRole?.endpointKeys || []"
              :key="code"
              :value="code"
              >{{ code }}</el-checkbox
            ></el-checkbox-group
          ></el-form-item
        >
        <el-form-item label="到期日期"
          ><el-date-picker
            v-model="form.expiresAt"
            type="date"
            value-format="YYYY-MM-DD"
            :disabled-date="(date) => date < new Date() || date > dayjs().add(365, 'day').toDate()"
        /></el-form-item>
      </el-form>
      <template #footer
        ><el-button @click="createVisible = false">取消</el-button
        ><el-button type="primary" @click="submitCreate">生成</el-button></template
      >
    </el-dialog>
    <el-dialog
      v-model="secretVisible"
      title="API 密钥仅展示一次"
      width="min(620px, 94vw)"
      :close-on-click-modal="false"
      ><el-alert
        type="warning"
        :closable="false"
        title="关闭后无法再次查看，请立即复制并安全保存。"
      />
      <div class="secret-value"><CopyText :value="revealedSecret" /></div>
      <template #footer
        ><el-button type="primary" @click="closeSecret">我已保存</el-button></template
      ></el-dialog
    >
  </section>
</template>

<style scoped>
.api-keys,
.key-list {
  display: grid;
  gap: 14px;
}
.api-keys header,
.key-item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.api-keys h3,
.api-keys p {
  margin: 0;
}
.api-keys p,
.key-item small {
  color: var(--muted-text);
}
.key-item {
  align-items: center;
  border: 1px solid var(--border-color);
  border-radius: 10px;
  padding: 14px;
}
.key-item > div {
  display: grid;
  flex: 1;
  gap: 4px;
  min-width: 0;
}
.scope-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  max-height: 240px;
  overflow: auto;
}
.secret-value {
  margin-top: 16px;
  padding: 14px;
  background: var(--app-bg);
  word-break: break-all;
}
@media (max-width: 700px) {
  .key-item {
    align-items: flex-start;
    flex-wrap: wrap;
  }
  .scope-list {
    grid-template-columns: 1fr;
  }
}
</style>
