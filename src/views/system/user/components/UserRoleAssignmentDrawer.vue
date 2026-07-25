<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, reactive, ref, watch } from 'vue'

import { assignUserRoles } from '@/api/system/users'
import CrudDrawer from '@/components/crud/CrudDrawer.vue'
import CrudForm from '@/components/crud/CrudForm.vue'
import { normalizedIds } from '@/views/system/role/roleDomain'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  user: { type: Object, default: null },
  roleOptions: { type: Array, default: () => [] }
})

const emit = defineEmits(['update:modelValue', 'saved'])
const saving = ref(false)
const originalSnapshot = ref('')
const form = reactive({ roleIds: [] })

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})
const title = computed(() => (props.user ? `分配角色 - ${props.user.username}` : '分配角色'))
const snapshot = computed(() =>
  JSON.stringify({ userId: props.user?.id || null, roleIds: normalizedIds(form.roleIds) })
)
const isDirty = computed(() => snapshot.value !== originalSnapshot.value)

function reset() {
  form.roleIds = [...(props.user?.roleIds || [])]
  originalSnapshot.value = snapshot.value
}

async function save() {
  if (!props.user?.id || !isDirty.value) return
  try {
    await ElMessageBox.confirm(
      `确定更新用户 ${props.user.username} 的角色？新的角色权限会立即生效。`,
      '确认分配角色',
      {
        type: 'warning',
        confirmButtonText: '保存角色',
        cancelButtonText: '继续编辑'
      }
    )
  } catch {
    return
  }

  saving.value = true
  try {
    await assignUserRoles(props.user.id, form.roleIds)
    ElMessage.success('角色已更新')
    visible.value = false
    emit('saved')
  } finally {
    saving.value = false
  }
}

watch(
  [() => props.modelValue, () => props.user],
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
    size="560px"
    @submit="save"
  >
    <el-alert
      class="role-assignment__alert"
      type="warning"
      show-icon
      :closable="false"
      title="保存后，用户的访问权限和数据范围会立即更新。"
    />
    <CrudForm :model="form" label-width="96px">
      <el-form-item label="用户">
        <el-input :model-value="user?.username || ''" disabled />
      </el-form-item>
      <el-form-item label="角色">
        <el-select
          v-model="form.roleIds"
          multiple
          filterable
          collapse-tags
          collapse-tags-tooltip
          placeholder="选择角色"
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
    </CrudForm>
  </CrudDrawer>
</template>

<style scoped>
.role-assignment__alert {
  margin-bottom: 16px;
}
</style>
