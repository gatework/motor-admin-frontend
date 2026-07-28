<script setup>
import { ElMessage } from 'element-plus'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import Sortable from 'sortablejs'

import {
  createPermission,
  deletePermission,
  listPermissions,
  reorderPermissions,
  updatePermission,
  updatePermissionStatus
} from '@/api/system/permissions'
import CrudPage from '@/components/crud/CrudPage.vue'
import CrudDrawer from '@/components/crud/CrudDrawer.vue'
import CrudForm from '@/components/crud/CrudForm.vue'
import IconRenderer from '@/components/common/IconRenderer.vue'
import { useCrud } from '@/composables/useCrud'
import { useOperationAccess } from '@/composables/useOperationAccess'
import { iconNames } from '@/icons'
import { componentMap } from '@/router/componentMap'
import { statusTagType } from '@/utils/format'
import { findNodePath } from '@/utils/tree'

defineOptions({ name: 'SystemPermissionPage' })

const formRef = ref()
const drawerVisible = ref(false)
const saving = ref(false)
const originalSnapshot = ref('')
const operationAccess = useOperationAccess()
let menuSortable = null

const crud = useCrud({
  listApi: listPermissions,
  deleteApi: deletePermission,
  defaultQuery: { keyword: '', type: '', status: '' },
  pagination: false
})

const form = reactive({
  id: null,
  parentId: null,
  name: '',
  key: '',
  type: 'catalog',
  path: '',
  component: '',
  icon: '',
  sortOrder: 0,
  visible: false,
  keepAlive: false,
  hideInTab: false,
  hideInBreadcrumb: false,
  affixTab: false,
  activePath: '',
  transitionName: '',
  status: 'enabled',
  builtin: false
})

const typeOptions = [
  { label: '目录', value: 'catalog' },
  { label: '内部页面', value: 'page' },
  { label: '业务操作', value: 'action' },
  { label: '外链', value: 'link' },
  { label: '内嵌页面', value: 'iframe' }
]
const creatableTypes = typeOptions

const componentKeys = Object.keys(componentMap).filter((key) => key !== 'account/index')
const iconOptions = iconNames
const navigationLike = computed(() => ['catalog', 'page', 'link', 'iframe'].includes(form.type))
const isEditing = computed(() => Boolean(form.id))
const drawerTitle = computed(() => (form.id ? '编辑权限与菜单节点' : '新增权限与菜单节点'))
const isDirty = computed(() => JSON.stringify(payloadForSnapshot()) !== originalSnapshot.value)
const parentOptions = computed(() => {
  const selectableType = form.type === 'action' ? 'page' : 'catalog'
  let nodes = crud.table.items
  if (!form.id) return filterParentNodes(nodes, selectableType)
  const current = findNodePath(crud.table.items, (node) => node.id === form.id).at(-1)
  const blockedIds = new Set()
  collectNodeIds(current, blockedIds)
  nodes = filterBlockedNodes(nodes, blockedIds)
  return filterParentNodes(nodes, selectableType)
})

const columns = [
  { prop: 'name', label: '节点名称', minWidth: 220, slot: 'name', hideable: false },
  { prop: 'key', label: '节点 Key', minWidth: 170, copyable: true },
  { prop: 'type', label: '节点类型', width: 108, slot: 'type' },
  { prop: 'path', label: '访问路径', minWidth: 160, slot: 'path' },
  { prop: 'component', label: '页面组件', minWidth: 170, slot: 'component' },
  { prop: 'visible', label: '菜单显示', width: 96, slot: 'visible' },
  { prop: 'status', label: '状态', width: 86, slot: 'status' },
  { prop: 'builtin', label: '内置', width: 86, slot: 'builtin' }
]

function flattenNodes(nodes, parentId = null, result = []) {
  nodes.forEach((node) => {
    result.push({ ...node, parentId: node.parentId ?? parentId })
    flattenNodes(node.children || [], node.id, result)
  })
  return result
}

function siblingsFor(parentId) {
  if (!parentId) return crud.table.items
  return flattenNodes(crud.table.items).find((node) => node.id === parentId)?.children || []
}

function rowId(element) {
  const className = [...element.classList].find((name) => name.startsWith('permission-row-'))
  return Number(className?.replace('permission-row-', '')) || null
}

async function handleMenuReorder(event) {
  const movedId = rowId(event.item)
  const nodes = flattenNodes(crud.table.items)
  const moved = nodes.find((node) => node.id === movedId)
  if (!moved || event.oldIndex === event.newIndex) return

  const siblings = [...siblingsFor(moved.parentId)]
  const siblingIds = new Set(siblings.map((node) => node.id))
  const rows = [...event.to.children]
  const movedIndex = rows.indexOf(event.item)
  const nextTarget = rows
    .slice(movedIndex + 1)
    .map(rowId)
    .find((id) => id && siblingIds.has(id) && id !== movedId)
  const previousTarget = rows
    .slice(0, movedIndex)
    .reverse()
    .map(rowId)
    .find((id) => id && siblingIds.has(id) && id !== movedId)
  const targetId = nextTarget || previousTarget
  if (!targetId) {
    ElMessage.warning('只能在同一上级节点内调整顺序')
    await crud.reload()
    return
  }

  const from = siblings.findIndex((node) => node.id === movedId)
  const [item] = siblings.splice(from, 1)
  const targetIndex = siblings.findIndex((node) => node.id === targetId)
  siblings.splice(nextTarget ? targetIndex : targetIndex + 1, 0, item)
  await reorderPermissions(
    siblings.map((node, index) => ({ id: node.id, sortOrder: (index + 1) * 10 }))
  )
  await crud.reload()
  ElMessage.success('菜单顺序已更新')
}

async function initializeMenuSortable() {
  await nextTick()
  menuSortable?.destroy()
  menuSortable = null
  if (!operationAccess.can('reorder_navigation')) {
    return
  }
  const body = document.querySelector('.permission-drag-table .el-table__body-wrapper tbody')
  if (!body) return
  menuSortable = Sortable.create(body, {
    animation: 160,
    handle: '.permission-drag-handle',
    ghostClass: 'permission-row--ghost',
    onEnd: handleMenuReorder
  })
}

const searchFields = [
  { key: 'keyword', label: '关键字', props: { placeholder: '名称/业务能力 Key/路径/组件' } },
  { key: 'type', label: '类型', type: 'select', options: typeOptions },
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
    label: '新增节点',
    operation: 'create_navigation',
    type: 'primary',
    icon: 'Plus',
    onClick: () => openCreate()
  }
]

const rowActions = [
  {
    key: 'create-child',
    label: '新增下级',
    operation: 'create_navigation',
    icon: 'Plus',
    visible: (row) => ['catalog', 'page'].includes(row.type),
    onClick: openCreateChild
  },
  {
    key: 'edit',
    label: '编辑',
    operation: 'update_navigation',
    icon: 'EditPen',
    onClick: openEdit
  },
  {
    key: 'status',
    label: '切换状态',
    operation: 'change_navigation_status',
    icon: 'SwitchButton',
    confirm: (row) => `确定将节点 ${row.name} ${row.status === 'enabled' ? '禁用' : '启用'}？`,
    onClick: toggleStatus
  },
  {
    key: 'delete',
    label: '删除',
    operation: 'delete_navigation',
    icon: 'Delete',
    danger: true,
    confirm: (row) => `确定删除节点 ${row.name}？`,
    onClick: (row) => crud.removeRow(row)
  }
]

const rules = {
  parentId: [
    {
      validator: (_rule, value, callback) => {
        if (form.type === 'action' && !value) callback(new Error('业务操作必须选择页面节点'))
        else callback()
      },
      trigger: 'change'
    }
  ],
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  key: [
    { required: true, message: '请输入节点 Key', trigger: 'blur' },
    {
      pattern: /^[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)*$/,
      message: '节点 Key 使用小写字母、数字、下划线，并以英文句点分段'
    }
  ],
  type: [{ required: true, message: '请选择节点类型', trigger: 'change' }],
  path: [{ validator: validatePath, trigger: 'blur' }],
  component: [{ validator: validateComponent, trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
}

function typeLabel(value) {
  return typeOptions.find((item) => item.value === value)?.label || value || '-'
}

function typeTagType(value) {
  return (
    {
      catalog: 'info',
      page: 'success',
      action: 'warning',
      link: 'primary',
      iframe: 'primary'
    }[value] || 'info'
  )
}

function collectNodeIds(node, target) {
  if (!node) return
  target.add(node.id)
  ;(node.children || []).forEach((child) => collectNodeIds(child, target))
}

function filterBlockedNodes(nodes = [], blockedIds = new Set()) {
  return nodes
    .filter((node) => !blockedIds.has(node.id))
    .map((node) => ({
      ...node,
      children: filterBlockedNodes(node.children || [], blockedIds)
    }))
}

function filterParentNodes(nodes = [], type) {
  return nodes.flatMap((node) => {
    const children = filterParentNodes(node.children || [], type)
    if (node.type !== type) return children
    return [{ ...node, children }]
  })
}

function validatePath(_rule, value, callback) {
  if (['catalog', 'page', 'link', 'iframe'].includes(form.type) && !value) {
    callback(
      new Error(
        form.type === 'link' || form.type === 'iframe' ? '请输入外部地址' : '请输入路由路径'
      )
    )
    return
  }
  if (['catalog', 'page'].includes(form.type) && value && !String(value).startsWith('/')) {
    callback(new Error('路由路径必须以 / 开头'))
    return
  }
  if (['link', 'iframe'].includes(form.type) && value && !/^https?:\/\//i.test(value)) {
    callback(new Error('外部地址必须以 http:// 或 https:// 开头'))
    return
  }
  callback()
}

function validateComponent(_rule, value, callback) {
  if (form.type === 'page' && !value) callback(new Error('请选择组件 Key'))
  else callback()
}

function payloadForSnapshot() {
  return {
    id: form.id,
    parentId: form.parentId,
    name: form.name,
    key: form.key,
    type: form.type,
    path: form.path,
    component: form.component,
    icon: form.icon,
    sortOrder: form.sortOrder,
    visible: form.visible,
    keepAlive: form.keepAlive,
    hideInTab: form.hideInTab,
    hideInBreadcrumb: form.hideInBreadcrumb,
    affixTab: form.affixTab,
    activePath: form.activePath,
    transitionName: form.transitionName,
    status: form.status
  }
}

function resetForm(row = {}, parent = null) {
  Object.assign(form, {
    id: row.id || null,
    parentId: parent?.id ?? row.parentId ?? null,
    name: row.name || '',
    key: row.key || '',
    type: row.type || 'catalog',
    path: row.path || '',
    component: row.component || '',
    icon: row.icon || '',
    sortOrder: row.sortOrder || 0,
    visible: row.visible ?? row.type !== 'action',
    keepAlive: row.keepAlive ?? false,
    hideInTab: row.metadata?.hideInTab ?? false,
    hideInBreadcrumb: row.metadata?.hideInBreadcrumb ?? false,
    affixTab: row.metadata?.affixTab ?? false,
    activePath: row.metadata?.activePath || '',
    transitionName: row.metadata?.transitionName || '',
    status: row.status || 'enabled',
    builtin: row.builtin || false
  })
  sanitizeByType(form.type)
  originalSnapshot.value = JSON.stringify(payloadForSnapshot())
}

function sanitizeByType(type) {
  if (!['catalog', 'page', 'link', 'iframe'].includes(type)) {
    form.path = ''
    form.component = ''
    form.icon = ''
    form.visible = false
    form.keepAlive = false
    form.hideInTab = false
    form.hideInBreadcrumb = false
    form.affixTab = false
    form.activePath = ''
    form.transitionName = ''
    return
  }
  if (type !== 'page') {
    form.component = ''
    form.keepAlive = false
    form.hideInTab = false
    form.affixTab = false
    form.transitionName = ''
  }
}

function handleTypeChange(type) {
  sanitizeByType(type)
  const parent = flattenNodes(crud.table.items).find((node) => node.id === form.parentId)
  const expectedParentType = type === 'action' ? 'page' : 'catalog'
  if (parent && parent.type !== expectedParentType) form.parentId = null
}

function openCreate() {
  resetForm()
  drawerVisible.value = true
}

function openCreateChild(parent) {
  resetForm({}, parent)
  if (parent.type === 'page') form.type = 'action'
  originalSnapshot.value = JSON.stringify(payloadForSnapshot())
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
    const payload = {
      parentId: form.parentId,
      name: form.name,
      icon: form.icon,
      sortOrder: form.sortOrder,
      visible: form.visible,
      keepAlive: form.keepAlive,
      metadata: {
        hideInTab: form.hideInTab,
        hideInBreadcrumb: form.hideInBreadcrumb,
        affixTab: form.affixTab,
        activePath: form.activePath,
        transitionName: form.transitionName
      }
    }
    Object.assign(payload, {
      key: form.key,
      type: form.type,
      path: form.path,
      component: form.component
    })
    if (!form.id) payload.status = form.status
    sanitizePayload(payload)
    if (form.id) await updatePermission(form.id, payload)
    else await createPermission(payload)
    ElMessage.success('保存成功')
    drawerVisible.value = false
    await crud.reload()
  } finally {
    saving.value = false
  }
}

function sanitizePayload(payload) {
  if (!payload.type) return
  if (!['catalog', 'page', 'link', 'iframe'].includes(payload.type)) {
    payload.path = ''
    payload.component = ''
    payload.icon = ''
    payload.visible = false
    payload.keepAlive = false
    payload.metadata = {}
    return
  }
  if (payload.type !== 'page') {
    payload.component = ''
    payload.keepAlive = false
  }
}

async function toggleStatus(row) {
  await updatePermissionStatus(row.id, row.status === 'enabled' ? 'disabled' : 'enabled')
  await crud.reload()
}

watch(() => crud.table.items, initializeMenuSortable)
onMounted(async () => {
  await crud.loadData()
  await initializeMenuSortable()
})
onBeforeUnmount(() => menuSortable?.destroy())
</script>

<template>
  <CrudPage
    title="访问控制"
    description="统一查看业务能力树，并维护目录、外链和内嵌页面"
    :crud="crud"
    :columns="columns"
    :search-fields="searchFields"
    :toolbar-actions="toolbarActions"
    :row-actions="rowActions"
    table-title="访问控制节点"
    table-key="system-permissions"
    row-key="id"
    :show-pagination="false"
    :show-index="false"
    action-column-width="300"
    :table-props="{
      class: 'permission-drag-table',
      defaultExpandAll: true,
      treeProps: { children: 'children' },
      rowClassName: ({ row }) => `permission-row-${row.id}`
    }"
    mobile-title="name"
    mobile-subtitle="key"
    :mobile-fields="[
      { prop: 'type', label: '节点类型', slot: 'type' },
      { prop: 'path', label: '访问路径', slot: 'path' },
      { prop: 'visible', label: '菜单显示', slot: 'visible' },
      { prop: 'status', label: '状态', slot: 'status' }
    ]"
  >
    <template #name="{ row }">
      <div class="permission-node-name">
        <button
          v-if="row.type !== 'action' && operationAccess.can('reorder_navigation')"
          type="button"
          class="permission-drag-handle"
          aria-label="拖动调整顺序"
        >
          <span class="permission-drag-grip" aria-hidden="true" />
        </button>
        <span class="permission-node-name__text">{{ row.name }}</span>
      </div>
    </template>
    <template #type="{ row }">
      <el-tag :type="typeTagType(row.type)" effect="plain">
        {{ typeLabel(row.type) }}
      </el-tag>
    </template>
    <template #path="{ row }">
      {{ row.path || '-' }}
    </template>
    <template #component="{ row }">
      {{ row.component || '-' }}
    </template>
    <template #visible="{ row }">
      <el-tag :type="row.visible ? 'success' : 'info'">{{ row.visible ? '显示' : '隐藏' }}</el-tag>
    </template>
    <template #status="{ row }">
      <el-tag :type="statusTagType(row.status)">{{
        row.status === 'enabled' ? '启用' : '禁用'
      }}</el-tag>
    </template>
    <template #builtin="{ row }">
      <el-tag :type="row.builtin ? 'warning' : 'info'">{{ row.builtin ? '是' : '否' }}</el-tag>
    </template>

    <template #after>
      <CrudDrawer
        v-model="drawerVisible"
        :title="drawerTitle"
        :loading="saving"
        :dirty="isDirty"
        size="760px"
        @submit="save"
      >
        <CrudForm ref="formRef" :model="form" :rules="rules" label-width="108px" :columns="2">
          <el-form-item label="上级节点" prop="parentId">
            <el-tree-select
              v-model="form.parentId"
              :data="parentOptions"
              check-strictly
              :clearable="form.type !== 'action'"
              :props="{ label: 'name', value: 'id' }"
              :disabled="form.builtin"
            />
          </el-form-item>
          <el-form-item label="名称" prop="name">
            <el-input v-model="form.name" />
          </el-form-item>
          <el-form-item label="节点 Key" prop="key">
            <el-input v-model="form.key" :disabled="form.builtin" />
          </el-form-item>
          <el-form-item label="节点类型" prop="type">
            <el-select v-model="form.type" :disabled="form.builtin" @change="handleTypeChange">
              <el-option
                v-for="item in isEditing ? typeOptions : creatableTypes"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
          <template v-if="navigationLike">
            <el-form-item
              :label="form.type === 'link' || form.type === 'iframe' ? '外部地址' : '路由路径'"
              prop="path"
            >
              <el-input v-model="form.path" :disabled="form.builtin" />
            </el-form-item>
            <el-form-item v-if="form.type === 'page'" label="组件 Key" prop="component">
              <el-select v-model="form.component" filterable clearable :disabled="form.builtin">
                <el-option v-for="key in componentKeys" :key="key" :label="key" :value="key" />
              </el-select>
            </el-form-item>
            <el-form-item label="图标">
              <el-select
                v-model="form.icon"
                filterable
                clearable
                placeholder="选择 Element Plus 图标"
              >
                <el-option v-for="icon in iconOptions" :key="icon" :label="icon" :value="icon">
                  <span class="permission-icon-option">
                    <IconRenderer :name="icon" />
                    {{ icon }}
                  </span>
                </el-option>
              </el-select>
            </el-form-item>
            <el-form-item label="显示菜单">
              <el-switch v-model="form.visible" />
            </el-form-item>
            <el-form-item v-if="form.type === 'page'" label="缓存页面">
              <el-switch v-model="form.keepAlive" />
            </el-form-item>
            <el-form-item v-if="form.type === 'page'" label="固定标签">
              <el-switch v-model="form.affixTab" />
            </el-form-item>
            <el-form-item v-if="form.type === 'page'" label="隐藏标签">
              <el-switch v-model="form.hideInTab" />
            </el-form-item>
            <el-form-item label="隐藏面包屑">
              <el-switch v-model="form.hideInBreadcrumb" />
            </el-form-item>
            <el-form-item label="激活菜单">
              <el-input v-model="form.activePath" placeholder="/system/user" />
            </el-form-item>
            <el-form-item v-if="form.type === 'page'" label="切换动画">
              <el-select v-model="form.transitionName" clearable placeholder="跟随全局">
                <el-option label="Fade Slide" value="fade-slide" />
                <el-option label="Fade" value="fade" />
                <el-option label="Zoom Fade" value="zoom-fade" />
                <el-option label="无动画" value="none" />
              </el-select>
            </el-form-item>
          </template>
          <el-form-item label="排序">
            <el-input-number v-model="form.sortOrder" :min="0" controls-position="right" />
          </el-form-item>
          <el-form-item v-if="!isEditing" label="初始状态" prop="status">
            <el-select v-model="form.status" :disabled="form.builtin">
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
.permission-drag-handle {
  display: inline-grid;
  width: 24px;
  height: 24px;
  flex: 0 0 24px;
  place-items: center;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--muted-text);
  cursor: grab;
}

.permission-drag-grip {
  width: 10px;
  height: 15px;
  background-image: radial-gradient(circle, currentColor 1.25px, transparent 1.5px);
  background-position: 0 0;
  background-size: 5px 5px;
  opacity: 0.62;
}

.permission-drag-handle:hover {
  background: var(--surface-hover);
  color: var(--text-color);
}

.permission-drag-handle:active {
  cursor: grabbing;
}

.permission-node-name {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 6px;
}

.permission-icon-option {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.permission-node-name__text {
  min-width: 0;
  overflow: hidden;
  color: var(--text-color);
  text-overflow: ellipsis;
  white-space: nowrap;
}

:deep(.permission-row--ghost) {
  opacity: 0.45;
  background: var(--primary-soft-bg);
}
</style>
