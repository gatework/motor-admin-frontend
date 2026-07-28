<script setup>
import { ElMessage } from 'element-plus'
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { acceptInvitation } from '@/api/auth'
import PublicAccountShell from '@/components/auth/PublicAccountShell.vue'
import PublicPasswordFields from '@/components/auth/PublicPasswordFields.vue'
import { publicPasswordRules } from '@/components/auth/passwordFields'
import { usePasswordPolicy } from '@/composables/usePasswordPolicy'

const route = useRoute()
const router = useRouter()
const formRef = ref()
const token = ref('')
const loading = ref(false)
const completed = ref(false)
const { hint, validator: passwordValidator } = usePasswordPolicy()
const form = reactive({ password: '', passwordConfirmation: '' })
const rules = publicPasswordRules(form, passwordValidator)

async function submit() {
  await formRef.value.validate()
  loading.value = true
  try {
    await acceptInvitation({
      invitation_token: token.value,
      password: form.password,
      password_confirmation: form.passwordConfirmation
    })
    completed.value = true
    ElMessage.success('邀请已接受，请使用新密码登录')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  token.value = String(route.query.invitation_token || route.query.token || '')
})
</script>

<template>
  <PublicAccountShell
    title="接受团队邀请"
    description="邀请使用 Devise 一次性安全令牌。设置初始密码后，邀请即完成且不能再次使用。"
    eyebrow="TEAM INVITATION"
  >
    <el-result v-if="completed" icon="success" title="欢迎加入 motor-admin">
      <template #extra>
        <el-button type="primary" @click="router.replace('/login')">前往登录</el-button>
      </template>
    </el-result>
    <el-result
      v-else-if="!token"
      icon="warning"
      title="缺少邀请令牌"
      sub-title="请从邀请邮件打开完整链接，或联系管理员重新邀请。"
    />
    <el-form
      v-else
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      @keyup.enter="submit"
    >
      <el-alert
        title="设置一个只由你掌握的新密码"
        description="提交成功后，邀请链接会立即失效。"
        type="info"
        :closable="false"
        show-icon
      />
      <PublicPasswordFields
        v-model:password="form.password"
        v-model:confirmation="form.passwordConfirmation"
        :hint="hint"
        password-label="设置密码"
        confirmation-label="确认密码"
      />
      <el-button
        type="primary"
        size="large"
        class="invitation-form__submit"
        :loading="loading"
        @click="submit"
      >
        接受邀请并设置密码
      </el-button>
    </el-form>
  </PublicAccountShell>
</template>

<style scoped>
.invitation-form__submit {
  width: 100%;
  min-height: 46px;
  margin-top: 6px;
}

:deep(.el-alert) {
  margin-bottom: 22px;
}
</style>
