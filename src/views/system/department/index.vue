<script setup>
import { ElMessage } from 'element-plus'
import { computed, onMounted, reactive, ref } from 'vue'

import {
  createDepartment,
  deleteDepartment,
  listDepartments,
  updateDepartment,
  updateDepartmentStatus
} from '@/api/system/departments'
import CrudPage from '@/components/crud/CrudPage.vue'
import CopyText from '@/components/common/CopyText.vue'
import CrudDrawer from '@/components/crud/CrudDrawer.vue'
import CrudForm from '@/components/crud/CrudForm.vue'
import IconRenderer from '@/components/common/IconRenderer.vue'
import { useCrud } from '@/composables/useCrud'
import { useUserStore } from '@/stores/user'
import { formatDateTime, statusTagType } from '@/utils/format'
import { findNodePath } from '@/utils/tree'

defineOptions({ name: 'SystemDepartmentPage' })

const formRef = ref()
const user = useUserStore()
const drawerVisible = ref(false)
const saving = ref(false)
const originalSnapshot = ref('')

const crud = useCrud({
  listApi: listDepartments,
  deleteApi: deleteDepartment,
  defaultQuery: { keyword: '', status: '' },
  pagination: false
})

const form = reactive({
  id: null,
  parentId: null,
  name: '',
  code: '',
  sortOrder: 0,
  status: 'enabled'
})

const isEdit = computed(() => Boolean(form.id))
const canCreateRoot = computed(() => user.profile?.roles?.includes('super_admin'))
const drawerTitle = computed(() => (isEdit.value ? '编辑部门基础信息' : '新增部门'))
const isDirty = computed(() => JSON.stringify(payloadForSnapshot()) !== originalSnapshot.value)
const flatDepartments = computed(() => flattenDepartments(crud.table.items))
const departmentStats = computed(() => {
  const departments = flatDepartments.value
  return [
    {
      label: '部门总数',
      value: departments.length,
      hint: '当前组织节点',
      icon: 'OfficeBuilding',
      tone: 'primary'
    },
    {
      label: '启用部门',
      value: departments.filter((item) => item.status === 'enabled').length,
      hint: '可正常分配成员',
      icon: 'CircleCheck',
      tone: 'success'
    },
    {
      label: '一级部门',
      value: crud.table.items.length,
      hint: '直属根组织',
      icon: 'Share',
      tone: 'violet'
    },
    {
      label: '组织层级',
      value: maxDepartmentDepth(crud.table.items),
      hint: '当前最大层级',
      icon: 'Operation',
      tone: 'orange'
    }
  ]
})
const tableTitle = computed(() => `部门架构 · ${flatDepartments.value.length} 个部门`)
const parentOptions = computed(() => {
  if (!form.id) return crud.table.items
  const currentNode = findNodePath(crud.table.items, (node) => node.id === form.id).at(-1)
  const blockedIds = new Set()
  collectNodeIds(currentNode, blockedIds)
  return filterBlockedNodes(crud.table.items, blockedIds)
})

const columns = [
  { prop: 'name', label: '部门名称', minWidth: 230, hideable: false, slot: 'name' },
  { prop: 'code', label: '部门编码', minWidth: 180, slot: 'code' },
  { prop: 'status', label: '状态', width: 90, slot: 'status' },
  { prop: 'sortOrder', label: '排序', width: 90 },
  {
    prop: 'updatedAt',
    label: '更新时间',
    minWidth: 170,
    formatter: (row) => formatDateTime(row.updatedAt)
  }
]

const searchFields = [
  { key: 'keyword', label: '关键字', props: { placeholder: '名称/编码' } },
  {
    key: 'status',
    label: '状态',
    type: 'select',
    options: [
      { label: '启用', value: 'enabled' },
      { label: '禁用', value: 'disabled' }
    ]
  }
]

const toolbarActions = [
  {
    key: 'create',
    label: '新增部门',
    operation: 'create',
    type: 'primary',
    icon: 'Plus',
    visible: () => canCreateRoot.value,
    onClick: () => openCreate()
  }
]

const rowActions = [
  {
    key: 'create-child',
    label: '新增下级',
    operation: 'create',
    onClick: openCreateChild
  },
  {
    key: 'edit',
    label: '编辑资料',
    operation: 'update',
    onClick: openEdit
  },
  {
    key: 'status',
    label: '启用/停用',
    operation: 'change_status',
    confirm: (row) => `确定将部门 ${row.name} ${row.status === 'enabled' ? '禁用' : '启用'}？`,
    onClick: toggleStatus
  },
  {
    key: 'delete',
    label: '删除',
    operation: 'delete',
    danger: true,
    confirm: (row) => `确定删除部门 ${row.name}？此操作不可恢复。`,
    onClick: (row) => crud.removeRow(row)
  }
]

const rules = {
  name: [{ required: true, message: '请输入部门名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入部门编码', trigger: 'blur' }],
  status: [{ required: true, message: '请选择初始状态', trigger: 'change' }]
}

function collectNodeIds(node, target) {
  if (!node) return
  target.add(node.id)
  ;(node.children || []).forEach((child) => collectNodeIds(child, target))
}

function flattenDepartments(nodes = []) {
  return nodes.flatMap((node) => [node, ...flattenDepartments(node.children || [])])
}

function maxDepartmentDepth(nodes = [], depth = 1) {
  if (!nodes.length) return 0
  return Math.max(
    ...nodes.map((node) => maxDepartmentDepth(node.children || [], depth + 1) || depth)
  )
}

function rowClassName({ row }) {
  return row.parentId ? '' : 'department-row--root'
}

function filterBlockedNodes(nodes = [], blockedIds = new Set()) {
  return nodes
    .filter((node) => !blockedIds.has(node.id))
    .map((node) => ({
      ...node,
      children: filterBlockedNodes(node.children || [], blockedIds)
    }))
}

function departmentPayload() {
  return {
    parentId: form.parentId,
    name: form.name,
    code: form.code,
    sortOrder: form.sortOrder
  }
}

function payloadForSnapshot() {
  const payload = {
    id: form.id,
    ...departmentPayload()
  }
  if (!isEdit.value) payload.status = form.status
  return payload
}

function resetForm(row = {}, parent = null) {
  Object.assign(form, {
    id: row.id || null,
    parentId: parent?.id ?? row.parentId ?? null,
    name: row.name || '',
    code: row.code || '',
    sortOrder: row.sortOrder || 0,
    status: row.status || 'enabled'
  })
  originalSnapshot.value = JSON.stringify(payloadForSnapshot())
}

function openCreate() {
  if (!canCreateRoot.value) return
  resetForm()
  drawerVisible.value = true
}

function openCreateChild(parent) {
  resetForm({}, parent)
  drawerVisible.value = true
}

function openEdit(row) {
  resetForm(row)
  drawerVisible.value = true
}

async function save() {
  await formRef.value.validate()
  saving.value = true
  try {
    const payload = departmentPayload()
    if (!isEdit.value) payload.status = form.status
    if (isEdit.value) await updateDepartment(form.id, payload)
    else await createDepartment(payload)
    ElMessage.success(isEdit.value ? '部门基础信息已保存' : '部门已创建')
    drawerVisible.value = false
    await crud.reload()
  } finally {
    saving.value = false
  }
}

async function toggleStatus(row) {
  const nextStatus = row.status === 'enabled' ? 'disabled' : 'enabled'
  await updateDepartmentStatus(row.id, nextStatus)
  ElMessage.success(`部门已${nextStatus === 'enabled' ? '启用' : '禁用'}`)
  await crud.reload()
}

onMounted(crud.loadData)
</script>

<template>
  <CrudPage
    title="部门管理"
    description="维护部门层级、基础信息和状态"
    :crud="crud"
    :columns="columns"
    :search-fields="searchFields"
    :toolbar-actions="toolbarActions"
    :row-actions="rowActions"
    :table-title="tableTitle"
    table-key="system-departments"
    row-key="id"
    :show-pagination="false"
    :show-index="false"
    :table-props="{
      defaultExpandAll: true,
      rowClassName,
      treeProps: { children: 'children' }
    }"
  >
    <template #before>
      <section class="department-overview" aria-label="部门概览">
        <article
          v-for="stat in departmentStats"
          :key="stat.label"
          :class="['department-stat', `department-stat--${stat.tone}`]"
        >
          <span class="department-stat__icon"><IconRenderer :name="stat.icon" /></span>
          <div>
            <span class="department-stat__label">{{ stat.label }}</span>
            <strong>{{ stat.value }}</strong>
            <small>{{ stat.hint }}</small>
          </div>
        </article>
      </section>
    </template>
    <template #name="{ row }">
      <div class="department-name">
        <span class="department-name__icon"><IconRenderer name="OfficeBuilding" /></span>
        <div>
          <strong>{{ row.name }}</strong>
          <small v-if="row.children?.length">{{ row.children.length }} 个直属下级</small>
          <small v-else>末级部门</small>
        </div>
      </div>
    </template>
    <template #code="{ row }">
      <span class="department-code"><CopyText :value="row.code" /></span>
    </template>
    <template #status="{ row }">
      <el-tag :type="statusTagType(row.status)" effect="light" round>
        {{ row.status === 'enabled' ? '启用' : '禁用' }}
      </el-tag>
    </template>
    <template #after>
      <CrudDrawer
        v-model="drawerVisible"
        :title="drawerTitle"
        :loading="saving"
        :dirty="isDirty"
        size="680px"
        @submit="save"
      >
        <el-alert
          v-if="isEdit"
          class="department-form-alert"
          type="info"
          show-icon
          :closable="false"
          title="状态通过列表中的启用/停用操作单独维护。"
        />
        <CrudForm ref="formRef" :model="form" :rules="rules" label-width="96px" :columns="2">
          <el-form-item label="上级部门">
            <el-tree-select
              v-model="form.parentId"
              :data="parentOptions"
              check-strictly
              :clearable="canCreateRoot"
              :props="{ label: 'name', value: 'id', children: 'children' }"
            />
          </el-form-item>
          <el-form-item label="部门名称" prop="name">
            <el-input v-model="form.name" />
          </el-form-item>
          <el-form-item label="部门编码" prop="code">
            <el-input v-model="form.code" />
          </el-form-item>
          <el-form-item label="排序">
            <el-input-number v-model="form.sortOrder" :min="0" controls-position="right" />
          </el-form-item>
          <el-form-item v-if="!isEdit" label="初始状态" prop="status">
            <el-select v-model="form.status">
              <el-option label="启用" value="enabled" />
              <el-option label="禁用" value="disabled" />
            </el-select>
          </el-form-item>
        </CrudForm>
      </CrudDrawer>
    </template>
  </CrudPage>
</template>

<style scoped>
.department-overview {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.department-stat {
  position: relative;
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 14px;
  overflow: hidden;
  padding: 16px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--card-bg);
  box-shadow: var(--surface-shadow);
}

.department-stat::after {
  position: absolute;
  width: 72px;
  height: 72px;
  border-radius: 999px;
  background: currentcolor;
  content: '';
  opacity: 0.055;
  right: -24px;
  top: -28px;
}

.department-stat--primary {
  color: var(--primary-color);
}

.department-stat--success {
  color: var(--el-color-success);
}

.department-stat--violet {
  color: #7c3aed;
}

.department-stat--orange {
  color: #ea580c;
}

.department-stat__icon {
  display: grid;
  width: 42px;
  height: 42px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 11px;
  background: color-mix(in srgb, currentcolor 11%, var(--card-bg));
  font-size: 21px;
}

.department-stat > div {
  display: grid;
  min-width: 0;
  grid-template-columns: auto 1fr;
  align-items: baseline;
  column-gap: 10px;
}

.department-stat__label {
  color: var(--muted-text);
  font-size: 13px;
}

.department-stat strong {
  grid-column: 1 / -1;
  margin-top: 2px;
  color: var(--text-color);
  font-size: 25px;
  font-weight: 700;
  line-height: 1.2;
}

.department-stat small {
  grid-column: 1 / -1;
  margin-top: 4px;
  color: var(--muted-text);
  font-size: 12px;
}

.department-name {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
  padding: 2px 0;
}

.department-name__icon {
  display: grid;
  width: 30px;
  height: 30px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 8px;
  background: var(--primary-soft-bg);
  color: var(--primary-color);
}

.department-name > div {
  display: grid;
  min-width: 0;
  gap: 2px;
}

.department-name strong {
  overflow: hidden;
  color: var(--text-color);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.department-name small {
  color: var(--muted-text);
  font-size: 11px;
}

.department-code {
  display: inline-flex;
  max-width: 100%;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  padding: 3px 7px;
  background: var(--app-bg);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

:deep(.department-row--root > td) {
  background: color-mix(in srgb, var(--primary-soft-bg) 38%, var(--card-bg)) !important;
}

.department-form-alert {
  margin-bottom: 16px;
}

@media (max-width: 1100px) {
  .department-overview {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .department-overview {
    grid-template-columns: 1fr;
  }
}
</style>
