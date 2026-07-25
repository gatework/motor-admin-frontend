<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, reactive, ref, watch } from 'vue'

import { resetUserPassword } from '@/api/system/users'
import { usePasswordPolicy } from '@/composables/usePasswordPolicy'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  user: { type: Object, default: null }
})

const emit = defineEmits(['update:modelValue', 'saved'])
const passwordPolicy = usePasswordPolicy()
const formRef = ref()
const saving = ref(false)
const form = reactive({ password: '', passwordConfirmation: '' })
const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const rules = {
  password: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { validator: passwordPolicy.validator, trigger: 'blur' }
  ],
  passwordConfirmation: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (value !== form.password) callback(new Error('两次密码不一致'))
        else callback()
      },
      trigger: 'blur'
    }
  ]
}

async function submit() {
  if (!props.user?.id) return
  await formRef.value?.validate()
  try {
    await ElMessageBox.confirm(
      `确定重置用户 ${props.user.username || '-'} 的密码？原密码将立即失效。`,
      '确认重置密码',
      {
        type: 'warning',
        confirmButtonText: '重置密码',
        cancelButtonText: '继续编辑'
      }
    )
  } catch {
    return
  }

  saving.value = true
  try {
    await resetUserPassword(props.user.id, form.password, form.passwordConfirmation)
    visible.value = false
    ElMessage.success('密码已重置')
    emit('saved')
  } finally {
    saving.value = false
  }
}

watch(
  () => props.modelValue,
  (isVisible) => {
    if (!isVisible) return
    Object.assign(form, { password: '', passwordConfirmation: '' })
  }
)
</script>

<template>
  <el-dialog
    v-model="visible"
    title="重置密码"
    width="420px"
    destroy-on-close
    :close-on-click-modal="!saving"
    :close-on-press-escape="!saving"
  >
    <el-alert
      class="password-reset__alert"
      type="warning"
      show-icon
      :closable="false"
      :title="`正在重置用户 ${user?.username || '-'} 的密码`"
    />
    <el-form ref="formRef" :model="form" :rules="rules" label-width="96px">
      <el-form-item label="新密码" prop="password">
        <el-input v-model="form.password" type="password" show-password />
        <div class="form-hint">{{ passwordPolicy.hint.value }}</div>
      </el-form-item>
      <el-form-item label="确认密码" prop="passwordConfirmation">
        <el-input v-model="form.passwordConfirmation" type="password" show-password />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="saving" @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="submit">重置密码</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.password-reset__alert {
  margin-bottom: 16px;
}
</style>
