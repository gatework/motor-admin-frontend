<script setup>
import { ElMessage } from 'element-plus'
import { computed, reactive, ref, watch } from 'vue'

import { createUser, updateUser } from '@/api/system/users'
import CrudDrawer from '@/components/crud/CrudDrawer.vue'
import CrudForm from '@/components/crud/CrudForm.vue'
import { usePasswordPolicy } from '@/composables/usePasswordPolicy'
import { userRoleSelectionError } from '@/views/system/user/userCreatePolicy'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  user: { type: Object, default: null },
  roleOptions: { type: Array, default: () => [] },
  departmentTree: { type: Array, default: () => [] },
  canAssignRoles: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue', 'saved', 'department-change'])

const formRef = ref()
const saving = ref(false)
const originalSnapshot = ref('')
const passwordPolicy = usePasswordPolicy()
const form = reactive({
  id: null,
  username: '',
  name: '',
  email: '',
  phone: '',
  password: '',
  status: 'enabled',
  departmentId: null,
  roleIds: []
})

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})
const isEdit = computed(() => Boolean(form.id))
const title = computed(() => (isEdit.value ? '编辑用户资料' : '新增用户'))
const isDirty = computed(() => JSON.stringify(snapshotPayload()) !== originalSnapshot.value)

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  password: [
    {
      validator: (_rule, value, callback) => {
        if (!isEdit.value && !value) callback(new Error('请输入初始密码'))
        else if (!isEdit.value) passwordPolicy.validator(_rule, value, callback)
        else callback()
      },
      trigger: 'blur'
    }
  ],
  status: [{ required: true, message: '请选择初始状态', trigger: 'change' }],
  roleIds: [
    {
      validator: (_rule, value, callback) => {
        const message = userRoleSelectionError(form.status, value, props.canAssignRoles)
        if (message) callback(new Error(message))
        else callback()
      },
      trigger: 'change'
    }
  ]
}

function profilePayload() {
  return {
    name: form.name,
    email: form.email,
    phone: form.phone,
    departmentId: form.departmentId
  }
}

function createPayload() {
  const payload = {
    username: form.username,
    ...profilePayload(),
    password: form.password,
    status: form.status
  }
  if (props.canAssignRoles && form.roleIds.length) payload.roleIds = [...form.roleIds]
  return payload
}

function snapshotPayload() {
  const payload = { id: form.id, ...profilePayload() }
  if (!isEdit.value) {
    Object.assign(payload, {
      username: form.username,
      password: form.password,
      status: form.status,
      roleIds: props.canAssignRoles ? [...form.roleIds] : []
    })
  }
  return payload
}

function resetForm(user = {}) {
  Object.assign(form, {
    id: user.id || null,
    username: user.username || '',
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    password: '',
    status: user.status || 'enabled',
    departmentId: user.departmentId || null,
    roleIds: [...(user.roleIds || [])]
  })
  originalSnapshot.value = JSON.stringify(snapshotPayload())
}

function validateRoleSelection() {
  formRef.value?.validateField('roleIds').catch(() => {})
}

async function save() {
  if (!isEdit.value) {
    const roleError = userRoleSelectionError(form.status, form.roleIds, props.canAssignRoles)
    if (roleError) {
      ElMessage.warning(roleError)
      return
    }
  }
  await formRef.value?.validate()
  saving.value = true
  try {
    if (isEdit.value) await updateUser(form.id, profilePayload())
    else {
      await createUser(createPayload())
    }
    ElMessage.success(isEdit.value ? '用户资料已保存' : '用户已创建')
    visible.value = false
    emit('saved')
  } finally {
    saving.value = false
  }
}

watch(
  [() => props.modelValue, () => props.user],
  ([isVisible]) => {
    if (isVisible) resetForm(props.user || {})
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
    size="720px"
    @submit="save"
  >
    <el-alert
      v-if="isEdit"
      class="user-editor__alert"
      type="info"
      show-icon
      :closable="false"
      title="密码、状态和角色通过对应操作单独维护。"
    />
    <CrudForm ref="formRef" :model="form" :rules="rules" label-width="96px" :columns="2">
      <el-form-item label="用户名" prop="username">
        <el-input v-model="form.username" :disabled="isEdit" />
      </el-form-item>
      <el-form-item label="姓名" prop="name">
        <el-input v-model="form.name" />
      </el-form-item>
      <el-form-item label="邮箱" prop="email">
        <el-input v-model="form.email" />
      </el-form-item>
      <el-form-item label="手机号" prop="phone">
        <el-input v-model="form.phone" />
      </el-form-item>
      <el-form-item label="部门">
        <el-tree-select
          v-model="form.departmentId"
          :data="departmentTree"
          check-strictly
          clearable
          :props="{ label: 'name', value: 'id', children: 'children' }"
          @change="emit('department-change', $event)"
        />
      </el-form-item>
      <template v-if="!isEdit">
        <el-form-item label="初始密码" prop="password">
          <el-input v-model="form.password" type="password" show-password />
          <div class="form-hint">{{ passwordPolicy.hint.value }}</div>
        </el-form-item>
        <el-form-item label="初始状态" prop="status">
          <el-select v-model="form.status" @change="validateRoleSelection">
            <el-option label="启用" value="enabled" />
            <el-option label="禁用" value="disabled" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="canAssignRoles" label="初始角色" prop="roleIds">
          <el-select
            v-model="form.roleIds"
            multiple
            filterable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="
              form.status === 'enabled' ? '启用用户至少选择一个角色' : '禁用用户可暂不分配'
            "
          >
            <el-option
              v-for="role in roleOptions"
              :key="role.id"
              :label="role.status === 'enabled' ? role.name : `${role.name}（已禁用）`"
              :value="role.id"
              :disabled="role.status !== 'enabled'"
            />
          </el-select>
        </el-form-item>
      </template>
    </CrudForm>
  </CrudDrawer>
</template>

<style scoped>
.user-editor__alert {
  margin-bottom: 16px;
}
</style>
