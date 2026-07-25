<script setup>
import { ElMessage } from 'element-plus'
import { computed, onMounted, reactive, ref } from 'vue'

import {
  getInfrastructure,
  updateInfrastructure,
  validateInfrastructure
} from '@/api/system/configs'
import OperationButton from '@/components/common/OperationButton.vue'
import { useOperationAccess } from '@/composables/useOperationAccess'

const operationAccess = useOperationAccess('system:config')

const loading = ref(false)
const saving = ref(false)
const visible = ref(false)
const status = ref(null)
const form = reactive({ databaseUrl: '', redisUrl: '', currentPassword: '', confirmation: '' })
const validated = reactive({ database: false, redis: false })

const endpoint = (value) =>
  value?.host ? `${value.scheme}://${value.host}${value.port ? `:${value.port}` : ''}` : '未配置'
const canSave = computed(
  () =>
    validated.database &&
    validated.redis &&
    form.currentPassword &&
    form.confirmation === 'RESTART MOTOR ADMIN'
)

async function load() {
  if (!operationAccess.can('view_infrastructure')) return
  loading.value = true
  try {
    status.value = await getInfrastructure()
  } finally {
    loading.value = false
  }
}

function open() {
  Object.assign(form, { databaseUrl: '', redisUrl: '', currentPassword: '', confirmation: '' })
  Object.assign(validated, { database: false, redis: false })
  visible.value = true
}

async function validate(kind) {
  const url = kind === 'database' ? form.databaseUrl : form.redisUrl
  await validateInfrastructure(kind, url)
  validated[kind] = true
  ElMessage.success(`${kind === 'database' ? '数据库' : 'Redis'}连接验证成功`)
}

async function save() {
  saving.value = true
  try {
    await updateInfrastructure({ ...form })
    visible.value = false
    ElMessage.warning('基础设施配置已保存，请按部署流程重启服务')
    await load()
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  if (operationAccess.can('view_infrastructure')) load()
})
</script>

<template>
  <section v-loading="loading" class="infrastructure-panel">
    <header>
      <div>
        <h3>基础设施</h3>
        <p>数据库和 Sidekiq Redis 属于启动级配置，修改后必须重启。</p>
      </div>
      <OperationButton
        operation="update_infrastructure"
        page-key="system:config"
        type="warning"
        plain
        @click="open"
      >
        进入维护模式
      </OperationButton>
    </header>
    <div class="infrastructure-grid">
      <div>
        <span>PostgreSQL</span><strong>{{ endpoint(status?.database) }}</strong>
      </div>
      <div>
        <span>Sidekiq Redis</span><strong>{{ endpoint(status?.redis) }}</strong>
      </div>
      <div>
        <span>配置版本</span><strong>Revision {{ status?.revision ?? '-' }}</strong>
      </div>
    </div>

    <el-drawer v-model="visible" title="基础设施维护模式" size="620px">
      <el-alert
        type="warning"
        :closable="false"
        show-icon
        title="错误连接会导致系统无法启动。两个连接必须重新验证，保存后请受控重启。"
      />
      <el-form label-position="top" class="maintenance-form">
        <el-form-item label="PostgreSQL URL">
          <el-input
            v-model="form.databaseUrl"
            type="password"
            show-password
            @input="validated.database = false"
          />
          <OperationButton
            operation="validate_infrastructure"
            page-key="system:config"
            :type="validated.database ? 'success' : 'default'"
            @click="validate('database')"
            >{{ validated.database ? '已验证' : '验证数据库' }}</OperationButton
          >
        </el-form-item>
        <el-form-item label="Sidekiq Redis URL">
          <el-input
            v-model="form.redisUrl"
            type="password"
            show-password
            @input="validated.redis = false"
          />
          <OperationButton
            operation="validate_infrastructure"
            page-key="system:config"
            :type="validated.redis ? 'success' : 'default'"
            @click="validate('redis')"
            >{{
            validated.redis ? '已验证' : '验证 Redis'
          }}</OperationButton>
        </el-form-item>
        <el-form-item label="当前密码"
          ><el-input v-model="form.currentPassword" type="password" show-password
        /></el-form-item>
        <el-form-item label="确认词"
          ><el-input v-model="form.confirmation" placeholder="RESTART MOTOR ADMIN"
        /></el-form-item>
      </el-form>
      <template #footer
        ><el-button @click="visible = false">取消</el-button
        ><OperationButton
          operation="update_infrastructure"
          page-key="system:config"
          type="danger"
          :disabled="!canSave"
          :loading="saving"
          @click="save"
          >保存并等待重启</OperationButton
        ></template
      >
    </el-drawer>
  </section>
</template>

<style scoped>
.infrastructure-panel {
  margin-bottom: 12px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 16px;
  background: var(--card-bg);
  box-shadow: var(--surface-shadow);
}
.infrastructure-panel header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}
.infrastructure-panel h3,
.infrastructure-panel p {
  margin: 0;
}
.infrastructure-panel p,
.infrastructure-grid span {
  color: var(--muted-text);
}
.infrastructure-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-top: 16px;
}
.infrastructure-grid div {
  display: grid;
  gap: 5px;
  border-radius: var(--radius-sm);
  padding: 10px;
  background: var(--surface-muted);
}
.maintenance-form {
  margin-top: 18px;
}
.maintenance-form .el-form-item .el-button {
  margin-top: 8px;
}
@media (max-width: 767px) {
  .infrastructure-panel header {
    flex-direction: column;
  }
  .infrastructure-grid {
    grid-template-columns: 1fr;
  }
}
</style>
