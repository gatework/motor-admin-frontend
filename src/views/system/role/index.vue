<script setup>
import { ElMessage } from 'element-plus'
import { onMounted, ref } from 'vue'

import {
  deleteRole,
  getRoleDataScopeOptions,
  getRolePermissionOptions,
  listRoles,
  updateRoleStatus
} from '@/api/system/roles'
import CrudPage from '@/components/crud/CrudPage.vue'
import { useCrud } from '@/composables/useCrud'
import RoleDataScopeDrawer from '@/views/system/role/components/RoleDataScopeDrawer.vue'
import RoleEditorDrawer from '@/views/system/role/components/RoleEditorDrawer.vue'
import RolePermissionDrawer from '@/views/system/role/components/RolePermissionDrawer.vue'
import { labelForDataScope } from '@/views/system/role/roleDomain'
import { formatDateTime, statusTagType } from '@/utils/format'

defineOptions({ name: 'SystemRolePage' })

const editorVisible = ref(false)
const permissionVisible = ref(false)
const dataScopeVisible = ref(false)
const selectedRole = ref(null)
const permissionOptions = ref({})
const departmentTree = ref([])
const allowedDataScopes = ref([])

const crud = useCrud({
  listApi: listRoles,
  deleteApi: deleteRole,
  defaultQuery: { keyword: '', status: '', builtin: '' }
})

const columns = [
  { prop: 'code', label: '角色编码', minWidth: 150, copyable: true },
  { prop: 'name', label: '角色名称', minWidth: 130 },
  { prop: 'description', label: '职责说明', minWidth: 220 },
  { prop: 'dataScope', label: '数据范围', minWidth: 140, slot: 'dataScope' },
  { prop: 'builtin', label: '来源', width: 100, slot: 'builtin' },
  { prop: 'status', label: '状态', width: 90, slot: 'status' },
  { prop: 'sortOrder', label: '排序', width: 80 },
  { prop: 'updatedAt', label: '更新时间', minWidth: 170, slot: 'updatedAt' }
]

const searchFields = [
  { key: 'keyword', label: '关键字', props: { placeholder: '编码/名称/职责说明' } },
  {
    key: 'status',
    label: '状态',
    type: 'select',
    options: [
      { label: '启用', value: 'enabled' },
      { label: '禁用', value: 'disabled' }
    ]
  },
  {
    key: 'builtin',
    label: '角色来源',
    type: 'select',
    advanced: true,
    options: [
      { label: '系统内置', value: 'true' },
      { label: '业务自定义', value: 'false' }
    ]
  }
]

const toolbarActions = [
  {
    key: 'create',
    label: '新增角色',
    operation: 'create',
    type: 'primary',
    icon: 'Plus',
    onClick: openCreate
  }
]

const rowActions = [
  {
    key: 'edit',
    label: '编辑基础信息',
    operation: 'update',
    onClick: openEdit
  },
  {
    key: 'permissions',
    label: '权限授权',
    operation: 'assign_permissions',
    onClick: openPermissionAssignment
  },
  {
    key: 'data-scope',
    label: '数据范围',
    operation: 'change_data_scope',
    onClick: openDataScope
  },
  {
    key: 'status',
    label: (row) => (row.status === 'enabled' ? '停用' : '启用'),
    operation: 'change_status',
    danger: (row) => row.status === 'enabled',
    confirm: (row) =>
      `确定${row.status === 'enabled' ? '停用' : '启用'}角色 ${row.name}？该角色成员的权限会立即变化。`,
    onClick: toggleStatus
  },
  {
    key: 'delete',
    label: '删除',
    operation: 'delete',
    danger: true,
    confirm: (row) => `确定删除角色 ${row.name}？此操作不可恢复。`,
    onClick: (row) => crud.removeRow(row)
  }
]

function openCreate() {
  selectedRole.value = null
  editorVisible.value = true
}

function openEdit(row) {
  selectedRole.value = row
  editorVisible.value = true
}

async function openPermissionAssignment(row) {
  permissionOptions.value = await getRolePermissionOptions(row.id)
  selectedRole.value = row
  permissionVisible.value = true
}

async function openDataScope(row) {
  const options = await getRoleDataScopeOptions(row.id)
  departmentTree.value = options.departments || []
  allowedDataScopes.value = options.dataScopes || []
  selectedRole.value = row
  dataScopeVisible.value = true
}

async function toggleStatus(row) {
  const status = row.status === 'enabled' ? 'disabled' : 'enabled'
  await updateRoleStatus(row.id, status)
  ElMessage.success(`角色已${status === 'enabled' ? '启用' : '停用'}`)
  await crud.reload()
}

onMounted(crud.loadData)
</script>

<template>
  <CrudPage
    title="角色管理"
    description="分别维护角色职责、权限授权和数据范围"
    :crud="crud"
    :columns="columns"
    :search-fields="searchFields"
    :toolbar-actions="toolbarActions"
    :row-actions="rowActions"
    table-title="角色列表"
    table-key="system-roles"
    mobile-title="name"
    mobile-subtitle="code"
    :mobile-fields="[
      { prop: 'dataScope', label: '数据范围', slot: 'dataScope' },
      { prop: 'status', label: '状态', slot: 'status' }
    ]"
  >
    <template #dataScope="{ row }">
      {{ labelForDataScope(row.dataScope) }}
    </template>
    <template #builtin="{ row }">
      <el-tag :type="row.builtin ? 'warning' : 'info'" effect="plain">
        {{ row.builtin ? '系统内置' : '业务自定义' }}
      </el-tag>
    </template>
    <template #status="{ row }">
      <el-tag :type="statusTagType(row.status)">
        {{ row.status === 'enabled' ? '启用' : '停用' }}
      </el-tag>
    </template>
    <template #updatedAt="{ row }">
      {{ formatDateTime(row.updatedAt) }}
    </template>
  </CrudPage>

  <RoleEditorDrawer v-model="editorVisible" :role="selectedRole" @saved="crud.reload" />
  <RolePermissionDrawer
    v-model="permissionVisible"
    :role="selectedRole"
    :options="permissionOptions"
    @saved="crud.reload"
  />
  <RoleDataScopeDrawer
    v-model="dataScopeVisible"
    :role="selectedRole"
    :department-tree="departmentTree"
    :data-scopes="allowedDataScopes"
    @saved="crud.reload"
  />
</template>
