<script setup>
import { ElMessage } from 'element-plus'
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import { acceptInvitation, previewInvitation } from '@/api/auth'
import PublicAccountShell from '@/components/auth/PublicAccountShell.vue'
import PublicPasswordFields from '@/components/auth/PublicPasswordFields.vue'
import { publicPasswordRules } from '@/components/auth/passwordFields'
import { usePasswordPolicy } from '@/composables/usePasswordPolicy'

const router = useRouter()
const formRef = ref()
const token = ref('')
const preview = ref(null)
const loading = ref(false)
const checking = ref(true)
const completed = ref(false)
const { hint, validator: passwordValidator } = usePasswordPolicy()
const form = reactive({ username: '', name: '', password: '', passwordConfirmation: '' })
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  ...publicPasswordRules(form, passwordValidator)
}

async function submit() {
  await formRef.value.validate()
  loading.value = true
  try {
    await acceptInvitation({ token: token.value, ...form })
    completed.value = true
    ElMessage.success('账号已创建，请登录')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  token.value = params.get('token') || ''
  window.history.replaceState({}, document.title, '/invite')
  try {
    preview.value = token.value ? await previewInvitation(token.value) : null
    form.name = preview.value?.name || ''
  } catch {
    preview.value = null
  } finally {
    checking.value = false
  }
})
</script>

<template>
  <PublicAccountShell title="接受邀请" description="确认组织授权并完成账号设置">
    <el-skeleton v-if="checking" animated :rows="6" />
    <el-result v-else-if="completed" icon="success" title="邀请已接受"
      ><template #extra
        ><el-button type="primary" @click="router.replace('/login')">前往登录</el-button></template
      ></el-result
    >
    <el-result v-else-if="!preview" icon="error" title="邀请链接无效或已过期" />
    <template v-else>
      <el-descriptions :column="1" border>
        <el-descriptions-item label="邮箱">{{ preview.email }}</el-descriptions-item>
        <el-descriptions-item label="部门">{{
          preview.department?.name || '未分配'
        }}</el-descriptions-item>
        <el-descriptions-item label="角色"
          ><el-tag v-for="role in preview.roles" :key="role.id" class="invite-role">{{
            role.name
          }}</el-tag></el-descriptions-item
        >
      </el-descriptions>
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        @keyup.enter="submit"
      >
        <el-form-item label="用户名" prop="username"
          ><el-input v-model="form.username" autocomplete="username"
        /></el-form-item>
        <el-form-item label="姓名" prop="name"><el-input v-model="form.name" /></el-form-item>
        <PublicPasswordFields
          v-model:password="form.password"
          v-model:confirmation="form.passwordConfirmation"
          :hint="hint"
        />
        <el-button
          type="primary"
          size="large"
          class="public-form__submit"
          :loading="loading"
          @click="submit"
          >创建账号</el-button
        >
      </el-form>
    </template>
  </PublicAccountShell>
</template>

<style scoped>
.public-form__submit {
  width: 100%;
}
.invite-role {
  margin-right: 6px;
}
</style>
