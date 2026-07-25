<script setup>
import { ElMessage } from 'element-plus'
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'

import { updateAccount, updateAvatar } from '@/api/account'
import AccountAvatar from '@/views/account/components/AccountAvatar.vue'

const props = defineProps({
  profile: {
    type: Object,
    default: null
  },
  activeRole: {
    type: Object,
    default: null
  },
  readonly: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['profile-updated', 'change-section', 'dirty-change'])
const formRef = ref()
const saving = ref(false)
const avatarSaving = ref(false)
const saveError = ref('')
const avatarError = ref('')
const initialName = ref('')
const form = reactive({
  name: '',
  phone: ''
})

const displayName = computed(() => props.profile?.name || props.profile?.username || '')
const isDirty = computed(() => form.name.trim() !== initialName.value.trim())

const rules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }]
}

watch(
  () => props.profile,
  (profile) => {
    if (!isDirty.value) {
      form.name = profile?.name || ''
      initialName.value = profile?.name || ''
    }
    form.phone = profile?.phone || ''
  },
  { immediate: true }
)

watch(isDirty, (dirty) => emit('dirty-change', dirty), { immediate: true })

function errorMessage(error, fallback) {
  return error?.message || fallback
}

function resetProfile() {
  form.name = initialName.value
  saveError.value = ''
  formRef.value?.clearValidate()
}

async function saveProfile() {
  if (props.readonly || !isDirty.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  saveError.value = ''
  try {
    const updated = await updateAccount({ name: form.name })
    form.name = updated.name || form.name
    initialName.value = form.name
    emit('profile-updated', updated)
    ElMessage.success('资料已保存')
  } catch (error) {
    saveError.value = errorMessage(error, '资料保存失败，请重试')
  } finally {
    saving.value = false
  }
}

async function saveAvatar(payload) {
  if (props.readonly) return
  avatarSaving.value = true
  avatarError.value = ''
  try {
    const updated = await updateAvatar(payload)
    emit('profile-updated', updated)
    ElMessage.success('头像已更新')
  } catch (error) {
    avatarError.value = errorMessage(error, '头像更新失败，请重试')
  } finally {
    avatarSaving.value = false
  }
}

onBeforeUnmount(() => emit('dirty-change', false))
</script>

<template>
  <div class="account-section">
    <AccountAvatar
      :avatar-url="profile?.avatarUrl"
      :display-name="displayName"
      :loading="avatarSaving"
      :readonly="readonly"
      @save="saveAvatar"
    />
    <el-alert
      v-if="avatarError"
      class="account-profile__alert"
      type="error"
      :closable="false"
      show-icon
    >
      {{ avatarError }}
    </el-alert>
    <el-alert
      v-if="saveError"
      class="account-profile__alert"
      type="error"
      :closable="false"
      show-icon
    >
      {{ saveError }}
    </el-alert>
    <el-form ref="formRef" :model="form" :rules="rules" label-width="96px">
      <el-form-item label="用户名">
        <el-input :model-value="profile?.username || '-'" disabled />
      </el-form-item>
      <el-form-item label="姓名" prop="name">
        <el-input v-model="form.name" :disabled="readonly || saving" />
      </el-form-item>
      <el-form-item label="邮箱">
        <el-input :model-value="profile?.email || '-'" disabled />
      </el-form-item>
      <el-form-item label="手机号">
        <div class="account-section__inline">
          <el-input :model-value="form.phone || '-'" disabled />
          <el-button :disabled="readonly" @click="emit('change-section', 'security')">
            修改联系方式
          </el-button>
        </div>
      </el-form-item>
      <el-form-item label="当前角色">
        <el-input :model-value="activeRole?.name || '-'" disabled />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          :loading="saving"
          :disabled="readonly || !isDirty"
          @click="saveProfile"
        >
          保存资料
        </el-button>
        <el-button :disabled="saving || !isDirty" @click="resetProfile">还原</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<style scoped>
.account-section__inline {
  display: flex;
  width: 100%;
  gap: 8px;
}

.account-profile__alert {
  margin-bottom: 12px;
}

@media (max-width: 767px) {
  .account-section__inline {
    flex-direction: column;
  }
}
</style>
