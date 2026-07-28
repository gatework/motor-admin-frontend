<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { onMounted, reactive, ref } from 'vue'

import {
  assignUserRoles,
  createUser,
  deleteUser,
  getUserAssignmentOptions,
  inviteUser,
  listOnlineUsers,
  listUsers,
  lockUser,
  resetUserPassword,
  resendUserInvitation,
  revokeUserApiKey,
  revokeUserSession,
  unlockUser,
  updateUser,
  updateUserStatus
} from '@/api/system/users'
import PageContainer from '@/components/common/PageContainer.vue'
import { useOperationAccess } from '@/composables/useOperationAccess'
import { formatDateTime } from '@/utils/format'

defineOptions({ name: 'SystemUserPage' })

const access = useOperationAccess()
const loading = ref(false)
const saving = ref(false)
const rows = ref([])
const total = ref(0)
const editorVisible = ref(false)
const inviteVisible = ref(false)
const inviteSaving = ref(false)
const rolesVisible = ref(false)
const onlineVisible = ref(false)
const onlineLoading = ref(false)
const onlineRows = ref([])
const onlineTotal = ref(0)
const selected = ref(null)
const roleOptions = ref([])
const departmentOptions = ref([])
const query = reactive({ page: 1, pageSize: 20, keyword: '', status: '' })
const onlineQuery = reactive({ page: 1, pageSize: 20, keyword: '' })
const form = reactive({
  username: '',
  name: '',
  email: '',
  phone: '',
  status: 'enabled',
  departmentId: null,
  password: '',
  roleIds: []
})
const selectedRoleIds = ref([])
const inviteForm = reactive({
  username: '',
  name: '',
  email: '',
  phone: '',
  departmentId: null,
  roleIds: []
})

async function load() {
  loading.value = true
  try {
    const result = await listUsers(query)
    rows.value = result.items || []
    total.value = result.total || 0
  } finally {
    loading.value = false
  }
}

async function loadOptions(params = {}) {
  const result = await getUserAssignmentOptions(params)
  roleOptions.value = result.roles || []
  departmentOptions.value = result.departments || []
}

function resetForm(row = null) {
  selected.value = row
  Object.assign(form, {
    username: row?.username || '',
    name: row?.name || '',
    email: row?.email || '',
    phone: row?.phone || '',
    status: row?.status || 'enabled',
    departmentId: row?.departmentId || null,
    password: '',
    roleIds: row?.roleIds || []
  })
}

async function openEditor(row = null) {
  await loadOptions(row ? { userId: row.id } : {})
  resetForm(row)
  editorVisible.value = true
}

async function openInvitation() {
  await loadOptions()
  Object.assign(inviteForm, {
    username: '',
    name: '',
    email: '',
    phone: '',
    departmentId: null,
    roleIds: []
  })
  inviteVisible.value = true
}

async function sendInvitation() {
  if (!inviteForm.username || !inviteForm.name || !inviteForm.email || !inviteForm.roleIds.length) {
    return ElMessage.warning('请填写用户名、姓名、邮箱并至少选择一个角色')
  }
  inviteSaving.value = true
  try {
    await inviteUser(inviteForm)
    inviteVisible.value = false
    ElMessage.success('邀请邮件已发送')
    await load()
  } finally {
    inviteSaving.value = false
  }
}

async function save() {
  if (!selected.value && (!form.password || !form.roleIds.length)) {
    ElMessage.warning('创建用户必须填写初始密码并至少选择一个角色')
    return
  }
  saving.value = true
  try {
    const payload = {
      name: form.name,
      email: form.email,
      phone: form.phone,
      departmentId: form.departmentId
    }
    if (selected.value) {
      await updateUser(selected.value.id, payload)
    } else {
      await createUser({
        ...payload,
        username: form.username,
        password: form.password,
        roleIds: form.roleIds
      })
    }
    editorVisible.value = false
    ElMessage.success('用户已保存')
    await load()
  } finally {
    saving.value = false
  }
}

async function openRoles(row) {
  await loadOptions({ userId: row.id })
  selected.value = row
  selectedRoleIds.value = [...(row.roleIds || [])]
  rolesVisible.value = true
}

async function handleDepartmentChange(departmentId) {
  if (selected.value) return

  await loadOptions(departmentId ? { departmentId } : {})
  const assignableIds = new Set(roleOptions.value.map((role) => String(role.id)))
  form.roleIds = form.roleIds.filter((id) => assignableIds.has(String(id)))
}

async function saveRoles() {
  await assignUserRoles(selected.value.id, selectedRoleIds.value)
  rolesVisible.value = false
  ElMessage.success('角色已更新')
  await load()
}

async function toggleStatus(row) {
  await updateUserStatus(row.id, row.status === 'enabled' ? 'disabled' : 'enabled')
  await load()
}

async function toggleLock(row) {
  if (row.locked) await unlockUser(row.id)
  else await lockUser(row.id)
  await load()
}

async function sendReset(row) {
  await resetUserPassword(row.id)
  ElMessage.success('密码重置邮件已发送')
}

async function resendInvitation(row) {
  await resendUserInvitation(row.id)
  ElMessage.success('邀请邮件已重新发送')
}

async function revokeKey(row) {
  await revokeUserApiKey(row.id)
  ElMessage.success('API Key 已撤销')
  await load()
}

async function openOnlineUsers() {
  onlineVisible.value = true
  onlineQuery.page = 1
  await loadOnlineUsers()
}

async function loadOnlineUsers() {
  onlineLoading.value = true
  try {
    const result = await listOnlineUsers(onlineQuery)
    onlineRows.value = result.items || []
    onlineTotal.value = result.total || 0
  } finally {
    onlineLoading.value = false
  }
}

async function kickSession(row) {
  await ElMessageBox.confirm(`确定让用户 ${row.username} 立即退出当前登录会话？`, '踢出在线用户', {
    type: 'warning',
    confirmButtonText: '确认踢出'
  })
  await revokeUserSession(row.id)
  ElMessage.success('用户已退出登录')
  await loadOnlineUsers()
}

async function remove(row) {
  await ElMessageBox.confirm(`确定删除用户 ${row.username}？`, '删除用户', { type: 'warning' })
  await deleteUser(row.id)
  await load()
}

function decision(row, operation) {
  return access.resolve({ row, operation })
}

onMounted(load)
</script>

<template>
  <PageContainer
    title="用户管理"
    description="用户认证由 Devise 管理，API Key 直接保存在用户记录中"
  >
    <div class="user-page__toolbar">
      <el-input
        v-model="query.keyword"
        clearable
        placeholder="用户名、姓名或邮箱"
        @keyup.enter="load"
      />
      <el-select v-model="query.status" clearable placeholder="全部状态" @change="load">
        <el-option label="启用" value="enabled" />
        <el-option label="禁用" value="disabled" />
      </el-select>
      <el-button type="primary" @click="load">查询</el-button>
      <el-button @click="openOnlineUsers">
        <el-icon><Connection /></el-icon>
        在线用户
      </el-button>
      <el-button v-if="access.can('invite')" @click="openInvitation">
        <el-icon><Promotion /></el-icon>
        邀请用户
      </el-button>
      <el-button v-if="access.can('create')" type="primary" @click="openEditor()"
        >创建用户</el-button
      >
    </div>

    <el-table v-loading="loading" :data="rows">
      <el-table-column prop="username" label="用户名" min-width="140" />
      <el-table-column prop="name" label="姓名" min-width="120" />
      <el-table-column prop="email" label="邮箱" min-width="200" />
      <el-table-column prop="departmentName" label="部门" min-width="130" />
      <el-table-column label="角色" min-width="180">
        <template #default="{ row }">
          <el-tag v-for="role in row.roles" :key="role.id" effect="plain">{{ role.name }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="120">
        <template #default="{ row }">
          <el-tag v-if="row.invitationPending" type="warning" effect="light">待接受邀请</el-tag>
          <el-tag v-else-if="!row.confirmedAt" type="info" effect="light">待确认</el-tag>
          <el-tag v-else :type="row.status === 'enabled' ? 'success' : 'info'" effect="light">
            {{ row.status === 'enabled' ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="最后登录" width="180">
        <template #default="{ row }">{{ formatDateTime(row.lastSignInAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="290" fixed="right">
        <template #default="{ row }">
          <el-dropdown>
            <el-button link type="primary">操作</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-if="decision(row, 'update').visible"
                  :disabled="decision(row, 'update').disabled"
                  :title="decision(row, 'update').reason"
                  @click="openEditor(row)"
                  >编辑</el-dropdown-item
                >
                <el-dropdown-item
                  v-if="decision(row, 'assign_roles').visible"
                  :disabled="decision(row, 'assign_roles').disabled"
                  :title="decision(row, 'assign_roles').reason"
                  @click="openRoles(row)"
                  >分配角色</el-dropdown-item
                >
                <el-dropdown-item
                  v-if="decision(row, 'change_status').visible"
                  :disabled="decision(row, 'change_status').disabled"
                  :title="decision(row, 'change_status').reason"
                  @click="toggleStatus(row)"
                >
                  {{ row.status === 'enabled' ? '禁用' : '启用' }}
                </el-dropdown-item>
                <el-dropdown-item
                  v-if="decision(row, 'lock').visible"
                  :disabled="decision(row, 'lock').disabled"
                  :title="decision(row, 'lock').reason"
                  @click="toggleLock(row)"
                >
                  {{ row.locked ? '解锁' : '锁定' }}
                </el-dropdown-item>
                <el-dropdown-item
                  v-if="decision(row, 'invite').visible && row.invitationPending"
                  :disabled="decision(row, 'invite').disabled"
                  :title="decision(row, 'invite').reason"
                  @click="resendInvitation(row)"
                  >重新发送邀请</el-dropdown-item
                >
                <el-dropdown-item
                  v-if="decision(row, 'reset_password').visible"
                  :disabled="decision(row, 'reset_password').disabled"
                  :title="decision(row, 'reset_password').reason"
                  @click="sendReset(row)"
                  >发送密码重置邮件</el-dropdown-item
                >
                <el-dropdown-item
                  v-if="decision(row, 'manage_api_key').visible && row.apiKeyActive"
                  :disabled="decision(row, 'manage_api_key').disabled"
                  :title="decision(row, 'manage_api_key').reason"
                  @click="revokeKey(row)"
                  >撤销 API Key</el-dropdown-item
                >
                <el-dropdown-item
                  v-if="decision(row, 'delete').visible"
                  :disabled="decision(row, 'delete').disabled"
                  :title="decision(row, 'delete').reason"
                  divided
                  @click="remove(row)"
                  >删除</el-dropdown-item
                >
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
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

    <el-dialog v-model="editorVisible" :title="selected ? '编辑用户' : '创建用户'" width="620px">
      <el-form label-position="top">
        <el-form-item label="用户名"
          ><el-input v-model="form.username" :disabled="Boolean(selected)"
        /></el-form-item>
        <el-form-item label="姓名"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="邮箱"><el-input v-model="form.email" /></el-form-item>
        <el-form-item label="手机号"><el-input v-model="form.phone" /></el-form-item>
        <el-form-item label="部门">
          <el-tree-select
            v-model="form.departmentId"
            :data="departmentOptions"
            :props="{ label: 'name', value: 'id', children: 'children' }"
            check-strictly
            clearable
            @change="handleDepartmentChange"
          />
        </el-form-item>
        <el-form-item v-if="!selected" label="初始角色">
          <el-select v-model="form.roleIds" multiple filterable placeholder="至少选择一个启用角色">
            <el-option
              v-for="role in roleOptions"
              :key="role.id"
              :label="role.name"
              :value="role.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item v-if="!selected" label="初始密码">
          <el-input v-model="form.password" type="password" show-password />
        </el-form-item>
      </el-form>
      <template #footer
        ><el-button type="primary" :loading="saving" @click="save">保存</el-button></template
      >
    </el-dialog>

    <el-dialog v-model="rolesVisible" title="分配角色" width="520px">
      <el-checkbox-group v-model="selectedRoleIds">
        <el-checkbox v-for="role in roleOptions" :key="role.id" :value="role.id">{{
          role.name
        }}</el-checkbox>
      </el-checkbox-group>
      <template #footer><el-button type="primary" @click="saveRoles">保存</el-button></template>
    </el-dialog>

    <el-dialog v-model="inviteVisible" title="邀请新用户" width="620px">
      <el-alert
        title="系统将发送一次性设置密码链接，不会生成或展示临时明文密码。"
        type="info"
        :closable="false"
        show-icon
      />
      <el-form class="invite-form" label-position="top">
        <div class="invite-form__grid">
          <el-form-item label="用户名"><el-input v-model="inviteForm.username" /></el-form-item>
          <el-form-item label="姓名"><el-input v-model="inviteForm.name" /></el-form-item>
        </div>
        <el-form-item label="邮箱"><el-input v-model="inviteForm.email" /></el-form-item>
        <el-form-item label="手机号（可选）"><el-input v-model="inviteForm.phone" /></el-form-item>
        <el-form-item label="部门">
          <el-tree-select
            v-model="inviteForm.departmentId"
            :data="departmentOptions"
            :props="{ label: 'name', value: 'id', children: 'children' }"
            check-strictly
            clearable
          />
        </el-form-item>
        <el-form-item label="初始角色">
          <el-select v-model="inviteForm.roleIds" multiple filterable>
            <el-option
              v-for="role in roleOptions"
              :key="role.id"
              :label="role.name"
              :value="role.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="inviteVisible = false">取消</el-button>
        <el-button type="primary" :loading="inviteSaving" @click="sendInvitation">
          发送邀请
        </el-button>
      </template>
    </el-dialog>

    <el-drawer v-model="onlineVisible" title="在线用户" size="min(980px, 92vw)">
      <div class="online-users__toolbar">
        <el-input
          v-model="onlineQuery.keyword"
          clearable
          placeholder="用户名、姓名或邮箱"
          @keyup.enter="loadOnlineUsers"
        />
        <el-button type="primary" @click="loadOnlineUsers">查询</el-button>
        <el-button @click="loadOnlineUsers">刷新</el-button>
      </div>
      <el-table v-loading="onlineLoading" :data="onlineRows" height="calc(100dvh - 220px)">
        <el-table-column prop="username" label="用户" min-width="150">
          <template #default="{ row }">
            <div class="online-user__identity">
              <strong>{{ row.name }}</strong>
              <span>{{ row.username }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="departmentName" label="部门" min-width="120" />
        <el-table-column prop="ip" label="登录 IP" min-width="130" />
        <el-table-column label="登录时间" min-width="170">
          <template #default="{ row }">{{ formatDateTime(row.loginAt) }}</template>
        </el-table-column>
        <el-table-column label="最后活跃" min-width="170">
          <template #default="{ row }">{{ formatDateTime(row.lastSeenAt) }}</template>
        </el-table-column>
        <el-table-column prop="userAgent" label="客户端" min-width="220" show-overflow-tooltip />
        <el-table-column label="操作" width="110" fixed="right">
          <template #default="{ row }">
            <el-tooltip
              :content="decision(row, 'manage_session').reason || '踢出用户'"
              placement="top"
            >
              <el-button
                link
                type="danger"
                :disabled="decision(row, 'manage_session').disabled"
                @click="kickSession(row)"
              >
                踢出
              </el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        v-model:current-page="onlineQuery.page"
        v-model:page-size="onlineQuery.pageSize"
        :total="onlineTotal"
        layout="total, sizes, prev, pager, next"
        @current-change="loadOnlineUsers"
        @size-change="loadOnlineUsers"
      />
    </el-drawer>
  </PageContainer>
</template>

<style scoped>
.user-page__toolbar {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) 140px auto auto auto auto;
  gap: 10px;
  margin-bottom: 16px;
}

.online-users__toolbar {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) auto auto;
  gap: 10px;
  margin-bottom: 16px;
}

.online-user__identity {
  display: grid;
  gap: 3px;
}

.online-user__identity span {
  color: var(--muted-text);
  font-size: 12px;
}

.invite-form {
  margin-top: 20px;
}

.invite-form__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 767px) {
  .user-page__toolbar,
  .online-users__toolbar {
    grid-template-columns: 1fr;
  }

  .invite-form__grid {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
</style>
