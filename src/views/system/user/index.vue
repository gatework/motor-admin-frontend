<script setup>
import { ElMessage } from 'element-plus'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import {
  deleteUser,
  exportUsers,
  getUserAssignmentOptions,
  getUserFilterOptions,
  listUsers,
  lockUser,
  startImpersonation,
  updateUserStatus,
  unlockUser
} from '@/api/system/users'
import { resetUserMfa, revokeUserSessions, updateUserSessionPolicy } from '@/api/system/sessions'
import CopyText from '@/components/common/CopyText.vue'
import CrudPage from '@/components/crud/CrudPage.vue'
import { useCrud } from '@/composables/useCrud'
import { useOperationAccess } from '@/composables/useOperationAccess'
import { useSessionTransition } from '@/composables/useSessionTransition'
import { useUserStore } from '@/stores/user'
import UserApiKeyDialog from '@/views/system/user/components/UserApiKeyDialog.vue'
import UserEditorDrawer from '@/views/system/user/components/UserEditorDrawer.vue'
import UserPasswordResetDialog from '@/views/system/user/components/UserPasswordResetDialog.vue'
import UserRoleAssignmentDrawer from '@/views/system/user/components/UserRoleAssignmentDrawer.vue'
import { formatDateTime, statusTagType } from '@/utils/format'

defineOptions({ name: 'SystemUserPage' })

const router = useRouter()
const sessionTransition = useSessionTransition()
const operationAccess = useOperationAccess()
const currentUser = useUserStore()
const editorVisible = ref(false)
const roleVisible = ref(false)
const passwordVisible = ref(false)
const apiKeyVisible = ref(false)
const selectedUser = ref(null)
const roleOptions = ref([])
const departmentTree = ref([])
const filterOptions = ref({ departments: [], statuses: [], lockStates: [] })

const crud = useCrud({
  listApi: listUsers,
  deleteApi: deleteUser,
  defaultQuery: { keyword: '', status: '', locked: '', departmentId: '' },
  sortMap: { lastLoginAt: 'last_login_at' }
})

const canAssignRoles = computed(() => operationAccess.can('assign_roles'))

const columns = [
  {
    prop: 'username',
    label: '用户',
    minWidth: 220,
    sortable: true,
    hideable: false,
    slot: 'identity'
  },
  { prop: 'email', label: '联系方式', minWidth: 230, slot: 'contact' },
  { prop: 'departmentName', label: '组织与角色', minWidth: 240, slot: 'organization' },
  { prop: 'status', label: '状态', width: 90, slot: 'status', sortable: true },
  {
    prop: 'lastLoginAt',
    label: '登录与安全',
    minWidth: 260,
    slot: 'security',
    sortable: true
  }
]

const searchFields = [
  { key: 'keyword', label: '关键字', props: { placeholder: '用户名/姓名/邮箱/手机号' } },
  {
    key: 'status',
    label: '状态',
    type: 'select',
    options: () =>
      filterOptions.value.statuses.length
        ? filterOptions.value.statuses
        : [
            { label: '启用', value: 'enabled' },
            { label: '禁用', value: 'disabled' }
          ]
  },
  {
    key: 'locked',
    label: '锁定状态',
    type: 'select',
    advanced: true,
    options: () =>
      filterOptions.value.lockStates.length
        ? filterOptions.value.lockStates
        : [
            { label: '已锁定', value: 'true' },
            { label: '未锁定', value: 'false' }
          ]
  },
  {
    key: 'departmentId',
    label: '部门',
    type: 'treeSelect',
    advanced: true,
    options: () => filterOptions.value.departments,
    props: {
      placeholder: '全部部门',
      props: { label: 'name', value: 'id', children: 'children' }
    }
  }
]

const toolbarActions = [
  {
    key: 'invite',
    label: '邀请用户',
    operation: 'invite',
    type: 'primary',
    icon: 'Promotion',
    onClick: () => router.push('/system/invitation')
  },
  {
    key: 'create',
    label: '直接创建',
    operation: 'create',
    icon: 'Plus',
    onClick: openCreate
  }
]

const rowActions = [
  {
    key: 'edit',
    label: '编辑资料',
    operation: 'update',
    onClick: openEdit
  },
  {
    key: 'assign-roles',
    label: '分配角色',
    operation: 'assign_roles',
    onClick: openRoleAssignment
  },
  {
    key: 'status',
    label: (row) => (row.status === 'enabled' ? '禁用' : '启用'),
    operation: 'change_status',
    danger: (row) => row.status === 'enabled',
    confirm: (row) => `确定${row.status === 'enabled' ? '禁用' : '启用'}用户 ${row.username}？`,
    onClick: toggleStatus
  },
  {
    key: 'lock',
    label: (row) => (row.locked ? '解锁' : '锁定'),
    operation: 'change_lock_state',
    danger: (row) => !row.locked,
    confirm: (row) => `确定${row.locked ? '解锁' : '锁定'}用户 ${row.username}？`,
    onClick: toggleLock
  },
  {
    key: 'sessions',
    label: '在线会话',
    operation: 'view_sessions',
    onClick: (row) => router.push({ path: '/system/session', query: { userId: row.id } })
  },
  {
    key: 'session-policy',
    label: '切换登录策略',
    operation: 'change_session_policy',
    confirm: (row) =>
      `确定将 ${row.username} 设置为${row.allowMultipleSessions ? '单点' : '多点'}登录？关闭多点登录会撤销其全部会话。`,
    onClick: toggleSessionPolicy
  },
  {
    key: 'revoke-sessions',
    label: '踢出全部会话',
    operation: 'terminate_sessions',
    danger: true,
    confirm: (row) => `确定踢出 ${row.username} 的全部在线会话？`,
    onClick: revokeAllSessions
  },
  {
    key: 'reset-mfa',
    label: '重置二次认证',
    operation: 'reset_mfa',
    danger: true,
    confirm: (row) => `确定重置 ${row.username} 的全部二次认证方式和恢复码？`,
    onClick: resetMfa
  },
  {
    key: 'api-keys',
    label: 'API 密钥处置',
    operation: 'manage_api_keys',
    onClick: openApiKeys
  },
  {
    key: 'reset-password',
    label: '重置密码',
    operation: 'reset_password',
    danger: true,
    onClick: openPasswordReset
  },
  {
    key: 'impersonate',
    label: '身份代入',
    operation: 'impersonate',
    confirm: (row) => `确定切换到用户 ${row.username} 的身份？`,
    onClick: impersonate
  },
  {
    key: 'delete',
    label: '删除',
    operation: 'delete',
    danger: true,
    confirm: (row) => `确定删除用户 ${row.username}？此操作不可恢复。`,
    onClick: (row) => crud.removeRow(row)
  }
]

function selectUser(row) {
  selectedUser.value = row || null
}

function userInitial(row) {
  return String(row.name || row.username || '?')
    .trim()
    .charAt(0)
    .toUpperCase()
}

async function openCreate() {
  selectUser(null)
  await loadAssignmentOptions()
  editorVisible.value = true
}

function openEdit(row) {
  selectUser(row)
  editorVisible.value = true
}

async function openRoleAssignment(row) {
  selectUser(row)
  await loadAssignmentOptions({ userId: row.id })
  roleVisible.value = true
}

function openPasswordReset(row) {
  selectUser(row)
  passwordVisible.value = true
}

function openApiKeys(row) {
  selectUser(row)
  apiKeyVisible.value = true
}

async function toggleStatus(row) {
  const status = row.status === 'enabled' ? 'disabled' : 'enabled'
  await updateUserStatus(row.id, status)
  ElMessage.success(`用户已${status === 'enabled' ? '启用' : '禁用'}`)
  await crud.reload()
}

async function toggleLock(row) {
  if (row.locked) await unlockUser(row.id)
  else await lockUser(row.id)
  ElMessage.success(`用户已${row.locked ? '解锁' : '锁定'}`)
  await crud.reload()
}

async function toggleSessionPolicy(row) {
  await updateUserSessionPolicy(row.id, !row.allowMultipleSessions)
  ElMessage.success('登录策略已更新')
  await crud.reload()
}

async function revokeAllSessions(row) {
  await revokeUserSessions(row.id)
  ElMessage.success('全部在线会话已踢出')
  await crud.reload()
}

async function resetMfa(row) {
  await resetUserMfa(row.id)
  ElMessage.success('二次认证已重置')
  await crud.reload()
}

async function impersonate(row) {
  const result = await startImpersonation(row.id)
  await sessionTransition.afterTokenSwitch(result)
}

async function loadFilterOptions() {
  const result = await getUserFilterOptions()
  filterOptions.value = {
    departments: result?.departments || [],
    statuses: result?.statuses || [],
    lockStates: result?.lockStates || []
  }
  departmentTree.value = filterOptions.value.departments
}

async function loadAssignmentOptions(params = {}) {
  const result = await getUserAssignmentOptions(params)
  roleOptions.value = result?.roles || []
  departmentTree.value = result?.departments || filterOptions.value.departments
}

onMounted(async () => {
  await crud.loadData()
  try {
    await loadFilterOptions()
  } catch (error) {
    console.error('[users] filter options failed', error)
  }
})
</script>

<template>
  <CrudPage
    title="用户管理"
    description="分别维护用户资料、角色职责和账号安全状态"
    :crud="crud"
    :columns="columns"
    :search-fields="searchFields"
    :toolbar-actions="toolbarActions"
    :row-actions="rowActions"
    :row-action-limit="2"
    action-column-width="170"
    table-title="用户列表"
    table-key="system-users"
    :export-config="{
      request: exportUsers,
      operation: 'export',
      fileName: 'users.csv'
    }"
    mobile-title="username"
    mobile-subtitle="name"
    :mobile-fields="[
      { prop: 'email', label: '邮箱' },
      { prop: 'departmentName', label: '部门' },
      { prop: 'status', label: '状态', slot: 'status' }
    ]"
  >
    <template #identity="{ row }">
      <div class="user-identity">
        <span class="user-identity__avatar">{{ userInitial(row) }}</span>
        <div class="user-identity__content">
          <strong>{{ row.name || row.username }}</strong>
          <CopyText :value="row.username" />
        </div>
      </div>
    </template>
    <template #contact="{ row }">
      <div class="user-contact">
        <div>
          <span class="user-cell-label">邮箱</span>
          <CopyText :value="row.email" />
        </div>
        <div>
          <span class="user-cell-label">手机</span>
          <CopyText :value="row.phone" />
        </div>
      </div>
    </template>
    <template #organization="{ row }">
      <div class="user-organization">
        <strong>{{ row.departmentName || '未分配部门' }}</strong>
        <div class="user-role-list">
          <el-tag v-for="role in row.roles" :key="role.id" class="user-role" effect="plain">
            {{ role.name }}
          </el-tag>
          <span v-if="!row.roles?.length" class="muted-text">未分配角色</span>
        </div>
      </div>
    </template>
    <template #status="{ row }">
      <el-tag :type="statusTagType(row.locked ? 'locked' : row.status)">
        {{ row.locked ? '锁定' : row.status === 'enabled' ? '启用' : '禁用' }}
      </el-tag>
    </template>
    <template #security="{ row }">
      <div class="user-security">
        <div class="user-security__login">
          <span class="user-cell-label">最后登录</span>
          <span :title="formatDateTime(row.lastLoginAt)">{{
            formatDateTime(row.lastLoginAt)
          }}</span>
        </div>
        <div class="user-security-tags">
          <el-tag size="small" :type="row.allowMultipleSessions ? 'warning' : 'success'">
            {{ row.allowMultipleSessions ? '多点登录' : '单点登录' }}
          </el-tag>
          <el-tag size="small" :type="row.mfaMethods?.length ? 'success' : 'info'">
            {{ row.mfaMethods?.length ? `MFA: ${row.mfaMethods.join('/')}` : '未启用 MFA' }}
          </el-tag>
          <el-tag v-if="row.activeSessionCount" size="small" type="info">
            {{ row.activeSessionCount }} 个会话
          </el-tag>
        </div>
      </div>
    </template>
  </CrudPage>

  <UserEditorDrawer
    v-model="editorVisible"
    :user="selectedUser"
    :role-options="roleOptions"
    :department-tree="departmentTree"
    :can-assign-roles="canAssignRoles"
    @department-change="loadAssignmentOptions({ departmentId: $event || undefined })"
    @saved="crud.reload"
  />
  <UserRoleAssignmentDrawer
    v-model="roleVisible"
    :user="selectedUser"
    :role-options="roleOptions"
    @saved="crud.reload"
  />
  <UserPasswordResetDialog v-model="passwordVisible" :user="selectedUser" @saved="crud.reload" />
  <UserApiKeyDialog
    v-model="apiKeyVisible"
    :user="selectedUser"
    :readonly="currentUser.isImpersonating"
    @changed="crud.reload"
  />
</template>

<style scoped>
.user-role {
  max-width: 132px;
}

.user-security-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.user-identity {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
}

.user-identity__avatar {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  place-items: center;
  border-radius: 9px;
  background: var(--primary-soft-bg);
  color: var(--primary-color);
  font-size: 14px;
  font-weight: 700;
}

.user-identity__content,
.user-contact,
.user-organization,
.user-security {
  display: grid;
  min-width: 0;
  gap: 5px;
}

.user-identity__content strong,
.user-organization strong {
  overflow: hidden;
  color: var(--text-color);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-identity__content :deep(.copyable-text) {
  color: var(--muted-text);
  font-size: 12px;
}

.user-contact > div,
.user-security__login {
  display: grid;
  min-width: 0;
  grid-template-columns: 34px minmax(0, 1fr);
  align-items: center;
  gap: 6px;
}

.user-contact :deep(.copyable-text),
.user-security__login > span:last-child {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-cell-label {
  color: var(--muted-text);
  font-size: 11px;
}

.user-role-list {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  gap: 4px;
}

.user-security__login {
  grid-template-columns: 50px minmax(0, 1fr);
  font-size: 12px;
}
</style>
