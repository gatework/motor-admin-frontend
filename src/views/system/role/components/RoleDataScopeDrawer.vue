<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, reactive, ref, watch } from 'vue'

import { updateRoleDataScope } from '@/api/system/roles'
import CrudDrawer from '@/components/crud/CrudDrawer.vue'
import CrudForm from '@/components/crud/CrudForm.vue'
import { DATA_SCOPE_OPTIONS, normalizedIds } from '@/views/system/role/roleDomain'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  role: { type: Object, default: null },
  departmentTree: { type: Array, default: () => [] },
  dataScopes: { type: Array, default: () => [] }
})

const emit = defineEmits(['update:modelValue', 'saved'])
const formRef = ref()
const saving = ref(false)
const originalSnapshot = ref('')
const form = reactive({ dataScope: 'self', departmentIds: [] })

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})
const title = computed(() => (props.role?.name ? `数据范围 - ${props.role.name}` : '数据范围'))
const dataScopeOptions = computed(() => {
  if (!props.dataScopes.length) return DATA_SCOPE_OPTIONS
  const allowed = new Set(props.dataScopes)
  return DATA_SCOPE_OPTIONS.filter((option) => allowed.has(option.value))
})
const selectedDepartmentIds = computed(() =>
  form.dataScope === 'custom_departments' ? normalizedIds(form.departmentIds) : []
)
const snapshot = computed(() =>
  JSON.stringify({
    roleId: props.role?.id || null,
    dataScope: form.dataScope,
    departmentIds: selectedDepartmentIds.value
  })
)
const isDirty = computed(() => snapshot.value !== originalSnapshot.value)

const rules = {
  dataScope: [{ required: true, message: '请选择数据范围', trigger: 'change' }],
  departmentIds: [
    {
      validator: (_rule, value, callback) => {
        if (form.dataScope === 'custom_departments' && !value?.length) {
          callback(new Error('请选择至少一个部门'))
          return
        }
        callback()
      },
      trigger: 'change'
    }
  ]
}

function reset() {
  Object.assign(form, {
    dataScope: props.role?.dataScope || 'self',
    departmentIds: [...(props.role?.departmentIds || [])]
  })
  originalSnapshot.value = snapshot.value
}

async function save() {
  if (!props.role?.id || !isDirty.value) return
  await formRef.value?.validate()
  try {
    await ElMessageBox.confirm(
      `确定更新角色 ${props.role.name} 的数据范围？保存后会立即影响可见数据。`,
      '确认保存数据范围',
      {
        type: 'warning',
        confirmButtonText: '保存范围',
        cancelButtonText: '继续编辑'
      }
    )
  } catch {
    return
  }

  saving.value = true
  try {
    await updateRoleDataScope(props.role.id, form.dataScope, selectedDepartmentIds.value)
    ElMessage.success('数据范围已更新')
    visible.value = false
    emit('saved')
  } finally {
    saving.value = false
  }
}

watch(
  [() => props.modelValue, () => props.role],
  ([isVisible]) => {
    if (isVisible) reset()
  },
  { immediate: true }
)
</script>

<template>
  <CrudDrawer
    v-model="visible"
    :title="title"
    :loading="saving"
    :dirty="isDirty"
    :submit-disabled="!isDirty"
    size="680px"
    @submit="save"
  >
    <el-alert
      class="role-scope__alert"
      type="warning"
      show-icon
      :closable="false"
      title="保存后，角色成员可见的数据范围会立即变化。"
    />
    <CrudForm ref="formRef" :model="form" :rules="rules" label-width="108px" :columns="2">
      <el-form-item label="角色编码">
        <el-input :model-value="role?.code || ''" disabled />
      </el-form-item>
      <el-form-item label="角色名称">
        <el-input :model-value="role?.name || ''" disabled />
      </el-form-item>
      <el-form-item label="数据范围" prop="dataScope">
        <el-select v-model="form.dataScope">
          <el-option
            v-for="item in dataScopeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        v-if="form.dataScope === 'custom_departments'"
        label="自定义部门"
        prop="departmentIds"
      >
        <el-tree-select
          v-model="form.departmentIds"
          :data="departmentTree"
          multiple
          check-strictly
          show-checkbox
          collapse-tags
          collapse-tags-tooltip
          :props="{ label: 'name', value: 'id', children: 'children' }"
        />
      </el-form-item>
    </CrudForm>
  </CrudDrawer>
</template>

<style scoped>
.role-scope__alert {
  margin-bottom: 16px;
}
</style>
