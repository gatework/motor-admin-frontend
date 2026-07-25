<script setup>
import { ElMessage } from 'element-plus'
import { computed, onMounted, reactive, ref } from 'vue'

import {
  createInvitation,
  getInvitationCreateOptions,
  getInvitationFilterOptions,
  listInvitations,
  resendInvitation,
  revokeInvitation
} from '@/api/system/invitations'
import CrudPage from '@/components/crud/CrudPage.vue'
import CrudDrawer from '@/components/crud/CrudDrawer.vue'
import { useCrud } from '@/composables/useCrud'
import { formatDateTime, statusTagType } from '@/utils/format'

defineOptions({ name: 'SystemInvitationPage' })

const formRef = ref()
const drawerVisible = ref(false)
const saving = ref(false)
const roles = ref([])
const departments = ref([])
const form = reactive({ email: '', name: '', roleIds: [], departmentId: null })
const dirty = computed(() =>
  Boolean(form.email || form.name || form.roleIds.length || form.departmentId)
)
const crud = useCrud({
  listApi: listInvitations,
  defaultQuery: { email: '', status: '', departmentId: '', startTime: '', endTime: '' },
  sortMap: { expiresAt: 'expires_at', sentAt: 'sent_at' }
})

const columns = [
  { prop: 'email', label: '邮箱', minWidth: 200, copyable: true },
  { prop: 'name', label: '受邀人', minWidth: 120 },
  { prop: 'roles', label: '预设角色', minWidth: 180, slot: 'roles' },
  { prop: 'department', label: '部门', minWidth: 130, slot: 'department' },
  { prop: 'inviter', label: '邀请人', minWidth: 130, slot: 'inviter' },
  { prop: 'status', label: '状态', width: 100, slot: 'status' },
  { prop: 'sentAt', label: '发送时间', minWidth: 170, slot: 'sentAt', sortable: true },
  { prop: 'expiresAt', label: '到期时间', minWidth: 170, slot: 'expiresAt', sortable: true }
]
const searchFields = [
  { key: 'email', label: '邮箱', props: { placeholder: '精确邮箱' } },
  {
    key: 'status',
    label: '状态',
    type: 'select',
    options: [
      { label: '待接受', value: 'pending' },
      { label: '已接受', value: 'accepted' },
      { label: '已撤销', value: 'revoked' },
      { label: '已过期', value: 'expired' }
    ]
  },
  {
    key: 'departmentId',
    label: '部门',
    type: 'treeSelect',
    advanced: true,
    options: () => departments.value,
    props: { props: { label: 'name', value: 'id', children: 'children' }, checkStrictly: true }
  },
  {
    key: 'timeRange',
    label: '创建时间',
    type: 'dateRange',
    advanced: true,
    rangeKeys: ['startTime', 'endTime']
  }
]
const toolbarActions = [
  {
    key: 'create',
    label: '发起邀请',
    operation: 'create',
    type: 'primary',
    icon: 'Promotion',
    onClick: openCreate
  }
]
const rowActions = [
  {
    key: 'resend',
    label: '重发',
    operation: 'resend',
    confirm: (row) => `确定重发给 ${row.email}？旧链接会立即失效。`,
    onClick: resend
  },
  {
    key: 'revoke',
    label: '撤销',
    operation: 'revoke',
    danger: true,
    confirm: (row) => `确定撤销 ${row.email} 的邀请？`,
    onClick: revoke
  }
]

function resetForm() {
  Object.assign(form, { email: '', name: '', roleIds: [], departmentId: null })
  formRef.value?.clearValidate()
}

async function openCreate() {
  resetForm()
  await loadCreateOptions()
  drawerVisible.value = true
}

async function save() {
  await formRef.value.validate()
  saving.value = true
  try {
    await createInvitation({ ...form })
    ElMessage.success('邀请已创建，邮件正在投递')
    drawerVisible.value = false
    resetForm()
    await crud.reload()
  } finally {
    saving.value = false
  }
}

async function resend(row) {
  await resendInvitation(row.id)
  ElMessage.success('邀请已重发，旧链接已失效')
  await crud.reload()
}

async function revoke(row) {
  await revokeInvitation(row.id)
  ElMessage.success('邀请已撤销')
  await crud.reload()
}

async function loadRoleOptions(departmentId = null) {
  const result = await getInvitationCreateOptions({ departmentId: departmentId || undefined })
  roles.value = result?.roles || []
  departments.value = result?.departments || departments.value
  const allowedIds = new Set(roles.value.map((role) => role.id))
  form.roleIds = form.roleIds.filter((id) => allowedIds.has(id))
}

onMounted(async () => {
  await crud.loadData()
  const result = await getInvitationFilterOptions()
  departments.value = result?.departments || []
})

async function loadCreateOptions() {
  const result = await getInvitationCreateOptions({})
  roles.value = result?.roles || []
  departments.value = result?.departments || departments.value
}
</script>

<template>
  <CrudPage
    title="邀请管理"
    description="在当前权限和数据范围内邀请用户并预设角色、部门"
    :crud="crud"
    :columns="columns"
    :search-fields="searchFields"
    :toolbar-actions="toolbarActions"
    :row-actions="rowActions"
    table-title="邀请记录"
    table-key="system-invitations"
    action-column-width="150"
    mobile-title="email"
    mobile-subtitle="name"
    :mobile-fields="[
      { prop: 'status', label: '状态', slot: 'status' },
      { prop: 'department', label: '部门', slot: 'department' },
      { prop: 'expiresAt', label: '到期时间', slot: 'expiresAt' }
    ]"
  >
    <template #roles="{ row }">
      <el-tag v-for="role in row.roles" :key="role.id" class="invitation-role" effect="plain">{{
        role.name
      }}</el-tag>
    </template>
    <template #department="{ row }">{{ row.department?.name || '-' }}</template>
    <template #inviter="{ row }">{{ row.inviter?.name || row.inviter?.username || '-' }}</template>
    <template #status="{ row }">
      <el-tag :type="statusTagType(row.status)" effect="plain">
        {{
          { pending: '待接受', accepted: '已接受', revoked: '已撤销', expired: '已过期' }[
            row.status
          ] || row.status
        }}
      </el-tag>
    </template>
    <template #sentAt="{ row }">{{ formatDateTime(row.sentAt) }}</template>
    <template #expiresAt="{ row }">{{ formatDateTime(row.expiresAt) }}</template>
    <template #after>
      <CrudDrawer
        v-model="drawerVisible"
        title="发起用户邀请"
        :loading="saving"
        :dirty="dirty"
        :submit-disabled="!form.email || !form.roleIds.length"
        @submit="save"
        @close="resetForm"
      >
        <el-alert
          type="info"
          :closable="false"
          show-icon
          title="受邀人通过一次性邮件链接设置用户名和密码，完成后仍需走统一登录与 MFA 流程。"
        />
        <el-form ref="formRef" :model="form" label-position="top" class="invitation-form">
          <el-form-item
            label="邮箱"
            prop="email"
            :rules="[{ required: true, type: 'email', message: '请输入有效邮箱', trigger: 'blur' }]"
          >
            <el-input v-model="form.email" autocomplete="email" />
          </el-form-item>
          <el-form-item label="姓名（可选）"><el-input v-model="form.name" /></el-form-item>
          <el-form-item
            label="预设角色"
            prop="roleIds"
            :rules="[
              {
                required: true,
                type: 'array',
                min: 1,
                message: '至少选择一个角色',
                trigger: 'change'
              }
            ]"
          >
            <el-select v-model="form.roleIds" multiple filterable class="invitation-form__control">
              <el-option v-for="role in roles" :key="role.id" :label="role.name" :value="role.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="部门（可选）">
            <el-tree-select
              v-model="form.departmentId"
              :data="departments"
              :props="{ label: 'name', value: 'id', children: 'children' }"
              check-strictly
              clearable
              class="invitation-form__control"
              @change="loadRoleOptions"
            />
          </el-form-item>
        </el-form>
      </CrudDrawer>
    </template>
  </CrudPage>
</template>

<style scoped>
.invitation-role {
  margin: 2px 4px 2px 0;
}
.invitation-form {
  display: grid;
  gap: 4px;
  margin-top: 18px;
}
.invitation-form__control {
  width: 100%;
}
</style>
