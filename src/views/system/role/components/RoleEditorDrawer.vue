<script setup>
import { ElMessage } from 'element-plus'
import { computed, reactive, ref, watch } from 'vue'

import { createRole, updateRole } from '@/api/system/roles'
import CrudDrawer from '@/components/crud/CrudDrawer.vue'
import CrudForm from '@/components/crud/CrudForm.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  role: { type: Object, default: null }
})

const emit = defineEmits(['update:modelValue', 'saved'])
const formRef = ref()
const saving = ref(false)
const originalSnapshot = ref('')
const form = reactive({
  id: null,
  code: '',
  name: '',
  description: '',
  status: 'enabled',
  sortOrder: 0,
  builtin: false
})

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})
const isEdit = computed(() => Boolean(form.id))
const isBuiltin = computed(() => Boolean(form.builtin))
const title = computed(() => (isEdit.value ? '编辑角色基础信息' : '新增角色'))
const snapshot = computed(() => {
  const payload = {
    id: form.id,
    code: form.code,
    name: form.name,
    description: form.description,
    sortOrder: form.sortOrder,
    builtin: form.builtin
  }
  if (!isEdit.value) payload.status = form.status
  return JSON.stringify(payload)
})
const isDirty = computed(() => snapshot.value !== originalSnapshot.value)

const rules = {
  code: [
    { required: true, message: '请输入角色编码', trigger: 'blur' },
    {
      pattern: /^[a-z][a-z0-9_:-]*$/,
      message: '编码只能包含小写字母、数字、下划线、冒号或短横线'
    }
  ],
  name: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
  status: [{ required: true, message: '请选择初始状态', trigger: 'change' }]
}

function reset(role = {}) {
  Object.assign(form, {
    id: role.id || null,
    code: role.code || '',
    name: role.name || '',
    description: role.description || '',
    status: role.status || 'enabled',
    sortOrder: role.sortOrder || 0,
    builtin: Boolean(role.builtin)
  })
  originalSnapshot.value = snapshot.value
}

async function save() {
  if (isBuiltin.value) {
    ElMessage.warning('内置角色不可编辑')
    return
  }
  await formRef.value?.validate()
  saving.value = true
  try {
    const payload = {
      name: form.name,
      description: form.description,
      sortOrder: form.sortOrder
    }
    if (!isEdit.value) {
      payload.code = form.code
      payload.status = form.status
    }
    if (isEdit.value) await updateRole(form.id, payload)
    else await createRole(payload)
    ElMessage.success(isEdit.value ? '角色基础信息已保存' : '角色已创建')
    visible.value = false
    emit('saved')
  } finally {
    saving.value = false
  }
}

watch(
  [() => props.modelValue, () => props.role],
  ([isVisible]) => {
    if (isVisible) reset(props.role || {})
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
    :submit-disabled="isBuiltin"
    size="760px"
    @submit="save"
  >
    <el-alert
      v-if="isBuiltin"
      class="role-editor__alert"
      type="warning"
      show-icon
      :closable="false"
      title="内置角色由系统维护，不能修改基础信息。"
    />
    <el-alert
      v-else-if="isEdit"
      class="role-editor__alert"
      type="info"
      show-icon
      :closable="false"
      title="状态、权限和数据范围通过对应操作单独维护。"
    />
    <CrudForm ref="formRef" :model="form" :rules="rules" label-width="108px" :columns="2">
      <el-form-item label="角色编码" prop="code">
        <el-input v-model="form.code" :disabled="isEdit || isBuiltin" />
      </el-form-item>
      <el-form-item label="角色名称" prop="name">
        <el-input v-model="form.name" :disabled="isBuiltin" />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input v-model="form.description" :disabled="isBuiltin" />
      </el-form-item>
      <el-form-item label="排序">
        <el-input-number
          v-model="form.sortOrder"
          :min="0"
          controls-position="right"
          :disabled="isBuiltin"
        />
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

<style scoped>
.role-editor__alert {
  margin-bottom: 16px;
}
</style>
