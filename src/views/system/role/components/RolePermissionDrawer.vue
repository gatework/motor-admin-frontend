<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, nextTick, reactive, ref, watch } from 'vue'

import { assignRolePermissions } from '@/api/system/roles'
import CrudDrawer from '@/components/crud/CrudDrawer.vue'
import CrudForm from '@/components/crud/CrudForm.vue'
import {
  mergeVisiblePermissionSelection,
  normalizedIds,
  permissionIdsWithAncestors
} from '@/views/system/role/roleDomain'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  role: { type: Object, default: null },
  options: { type: Object, default: () => ({ tree: [], selectedIds: [] }) }
})

const emit = defineEmits(['update:modelValue', 'saved'])
const treeRef = ref()
const saving = ref(false)
const originalSnapshot = ref('')
const keyword = ref('')
const form = reactive({ permissionIds: [] })

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})
const title = computed(() => (props.role?.name ? `业务授权 - ${props.role.name}` : '业务授权'))
const snapshot = computed(() =>
  JSON.stringify({
    roleId: props.role?.id || null,
    permissionIds: normalizedIds(form.permissionIds)
  })
)
const isDirty = computed(() => snapshot.value !== originalSnapshot.value)
const filteredTree = computed(() => filterTree(props.options.tree || [], keyword.value))

function filterTree(nodes = [], search = '') {
  const query = search.trim().toLowerCase()
  if (!query) return nodes
  return nodes.flatMap((node) => {
    const children = filterTree(node.children || [], search)
    const matches = [node.name, node.key, node.description].some((value) =>
      String(value || '')
        .toLowerCase()
        .includes(query)
    )
    return matches || children.length ? [{ ...node, children }] : []
  })
}

function treeIds(nodes = []) {
  return nodes.flatMap((node) => [node.id, ...treeIds(node.children || [])])
}

async function reset() {
  form.permissionIds = permissionIdsWithAncestors(
    props.options.selectedIds || [],
    props.options.tree || []
  )
  keyword.value = ''
  originalSnapshot.value = snapshot.value
  await nextTick()
  treeRef.value?.setCheckedKeys(form.permissionIds)
}

function syncSelection(_node, state = {}) {
  const checkedKeys = state.checkedKeys || treeRef.value?.getCheckedKeys() || []
  const selected = mergeVisiblePermissionSelection(
    form.permissionIds,
    checkedKeys,
    treeIds(filteredTree.value)
  )
  form.permissionIds = permissionIdsWithAncestors(selected, props.options.tree || [])
  nextTick(() => treeRef.value?.setCheckedKeys(form.permissionIds))
}

async function save() {
  syncSelection()
  if (!props.role?.id || !isDirty.value) return
  try {
    await ElMessageBox.confirm(
      `确定更新角色 ${props.role.name} 的业务权限？保存后立即生效。`,
      '确认保存授权',
      {
        type: 'warning',
        confirmButtonText: '保存授权',
        cancelButtonText: '继续编辑'
      }
    )
  } catch {
    return
  }

  saving.value = true
  try {
    await assignRolePermissions(props.role.id, { permissionIds: form.permissionIds })
    ElMessage.success('角色业务权限已更新')
    visible.value = false
    emit('saved')
  } finally {
    saving.value = false
  }
}

watch(
  [() => props.modelValue, () => props.role, () => props.options],
  ([isVisible]) => {
    if (isVisible) reset()
  },
  { immediate: true }
)

watch(keyword, () => {
  nextTick(() => treeRef.value?.setCheckedKeys(form.permissionIds))
})
</script>

<template>
  <CrudDrawer
    v-model="visible"
    :title="title"
    :loading="saving"
    :dirty="isDirty"
    :submit-disabled="!isDirty"
    size="760px"
    @submit="save"
  >
    <el-alert
      class="role-permission__alert"
      type="info"
      show-icon
      :closable="false"
      title="页面与操作使用同一业务权限树；选择操作时会自动保留所属页面和目录。"
    />
    <CrudForm :model="form" label-width="0" :columns="1">
      <el-input
        v-model="keyword"
        class="role-permission__search"
        clearable
        placeholder="搜索页面、业务操作或权限 Key"
      />
      <el-tree
        ref="treeRef"
        class="role-permission__tree"
        :data="filteredTree"
        node-key="id"
        show-checkbox
        check-strictly
        default-expand-all
        :props="{ label: 'name', children: 'children', disabled: 'disabled' }"
        @check="syncSelection"
      />
    </CrudForm>
  </CrudDrawer>
</template>

<style scoped>
.role-permission__alert {
  margin-bottom: 16px;
}

.role-permission__search {
  max-width: 420px;
  margin-bottom: 12px;
}

.role-permission__tree {
  max-height: 520px;
  overflow: auto;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 12px;
}
</style>
