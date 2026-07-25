<script setup>
import { ElMessageBox } from 'element-plus'
import { computed, onMounted, ref, watch } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'

import { getAccount } from '@/api/account'
import { stopImpersonation } from '@/api/system/users'
import PageContainer from '@/components/common/PageContainer.vue'
import { useSessionTransition } from '@/composables/useSessionTransition'
import { useAuthStore } from '@/stores/auth'
import { useUserStore } from '@/stores/user'
import AccountPreferences from '@/views/account/components/AccountPreferences.vue'
import AccountProfile from '@/views/account/components/AccountProfile.vue'
import AccountApiKeys from '@/views/account/components/AccountApiKeys.vue'
import AccountMfa from '@/views/account/components/AccountMfa.vue'
import AccountNotifications from '@/views/account/components/AccountNotifications.vue'
import AccountSecurity from '@/views/account/components/AccountSecurity.vue'
import AccountSecurityLogs from '@/views/account/components/AccountSecurityLogs.vue'
import AccountSessions from '@/views/account/components/AccountSessions.vue'
import AccountSidebar from '@/views/account/components/AccountSidebar.vue'

defineOptions({ name: 'AccountPage' })

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const user = useUserStore()
const sessionTransition = useSessionTransition(router)

const allSections = [
  { key: 'profile', label: '个人资料', icon: 'User' },
  { key: 'security', label: '安全设置', icon: 'Lock' },
  { key: 'sessions', label: '登录设备', icon: 'Monitor' },
  { key: 'api-keys', label: 'API 密钥', icon: 'Key' },
  { key: 'logs', label: '安全日志', icon: 'Tickets' },
  { key: 'notifications', label: '通知中心', icon: 'Bell' },
  { key: 'preferences', label: '偏好设置', icon: 'Setting' }
]
const sections = computed(() => (user.isImpersonating ? [allSections[0]] : allSections))

const activeSection = ref(normalizeSection(route.params.section))
const profileLoading = ref(false)
const profileError = ref(null)
const sectionDirty = ref(false)

const sectionTitle = computed(
  () => sections.value.find((section) => section.key === activeSection.value)?.label || '个人中心'
)
const isReadOnly = computed(() => user.isImpersonating)
const profileErrorMessage = computed(
  () => profileError.value?.message || '个人资料加载失败，请重试'
)

function normalizeSection(section) {
  return sections.value.some((item) => item.key === section) ? section : 'profile'
}

async function exitImpersonation() {
  await stopImpersonation()
  const accessToken = await auth.refreshAccessTokenWithoutAuthorization()
  await sessionTransition.afterTokenSwitch({ accessToken })
}

async function loadProfile() {
  profileLoading.value = true
  profileError.value = null
  try {
    user.setProfile(await getAccount())
  } catch (error) {
    profileError.value = error
  } finally {
    profileLoading.value = false
  }
}

async function confirmDiscardChanges() {
  if (!sectionDirty.value) return true

  try {
    await ElMessageBox.confirm('当前页面有未保存的修改，确定放弃并继续？', '未保存修改', {
      type: 'warning',
      confirmButtonText: '放弃修改',
      cancelButtonText: '继续编辑'
    })
    sectionDirty.value = false
    return true
  } catch {
    return false
  }
}

async function requestSection(section) {
  const next = normalizeSection(section)
  if (next === activeSection.value || !(await confirmDiscardChanges())) return
  await router.push({ name: 'AccountPage', params: { section: next } })
}

function handleProfileUpdated(profile) {
  user.setProfile(profile)
}

onBeforeRouteUpdate(async (to) => {
  const next = normalizeSection(to.params.section)
  if (next === activeSection.value) return true
  if (!(await confirmDiscardChanges())) return false
  activeSection.value = next
  return true
})

onBeforeRouteLeave(confirmDiscardChanges)

onMounted(async () => {
  if (route.params.section !== activeSection.value) {
    await router.replace({ name: 'AccountPage', params: { section: activeSection.value } })
  }
  await loadProfile()
})

watch(
  () => user.isImpersonating,
  async (isImpersonating) => {
    if (isImpersonating && activeSection.value !== 'profile') {
      activeSection.value = 'profile'
      await router.replace({ name: 'AccountPage', params: { section: 'profile' } })
    }
  }
)
</script>

<template>
  <PageContainer title="个人中心" :description="sectionTitle" :card="false">
    <div class="account-layout">
      <AccountSidebar
        :model-value="activeSection"
        :sections="sections"
        :profile="user.profile"
        :active-role="user.activeRole"
        :loading="profileLoading && !user.profile"
        @update:model-value="requestSection"
      />

      <section class="account-panel">
        <el-alert
          v-if="isReadOnly"
          class="account-panel__alert"
          type="warning"
          show-icon
          :closable="false"
          title="当前处于身份代入会话，账号资料与安全设置已设为只读。"
        >
          <el-button link type="warning" @click="exitImpersonation">退出身份代入</el-button>
        </el-alert>
        <el-alert
          v-if="profileError"
          class="account-panel__alert"
          type="error"
          show-icon
          :closable="false"
          :title="profileErrorMessage"
        >
          <template #default>
            <el-button link type="primary" :loading="profileLoading" @click="loadProfile">
              重试
            </el-button>
          </template>
        </el-alert>

        <el-skeleton v-if="profileLoading && !user.profile" animated :rows="8" />
        <el-empty v-else-if="!user.profile" description="暂无个人资料">
          <el-button type="primary" :loading="profileLoading" @click="loadProfile"
            >重新加载</el-button
          >
        </el-empty>
        <template v-else>
          <AccountProfile
            v-if="activeSection === 'profile'"
            :profile="user.profile"
            :active-role="user.activeRole"
            :readonly="isReadOnly"
            @profile-updated="handleProfileUpdated"
            @change-section="requestSection"
            @dirty-change="sectionDirty = $event"
          />
          <div v-else-if="activeSection === 'security'" class="account-security-stack">
            <AccountSecurity
              :profile="user.profile"
              :readonly="isReadOnly"
              @profile-updated="handleProfileUpdated"
              @dirty-change="sectionDirty = $event"
            />
            <AccountMfa :readonly="isReadOnly" />
          </div>
          <AccountSessions v-else-if="activeSection === 'sessions'" />
          <AccountApiKeys v-else-if="activeSection === 'api-keys'" :readonly="isReadOnly" />
          <AccountSecurityLogs v-else-if="activeSection === 'logs'" />
          <AccountNotifications v-else-if="activeSection === 'notifications'" />
          <AccountPreferences v-else :readonly="isReadOnly" @dirty-change="sectionDirty = $event" />
        </template>
      </section>
    </div>
  </PageContainer>
</template>

<style scoped>
.account-layout {
  display: grid;
  gap: var(--space-4);
}

.account-panel {
  min-width: 0;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: var(--space-6);
  background: var(--card-bg);
}

.account-panel__alert {
  margin-bottom: 16px;
}

.account-security-stack {
  display: grid;
  gap: 28px;
}

@media (max-width: 767px) {
  .account-panel {
    padding: var(--space-4);
  }
}
</style>
