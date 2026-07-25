<script setup>
import { ElMessage } from 'element-plus'
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'

import { getNotificationPreferences, updateNotificationPreferences } from '@/api/account'
import UiPreferencesPanel from '@/components/common/UiPreferencesPanel.vue'
import SettingsRow from '@/components/settings/SettingsRow.vue'
import SettingsSection from '@/components/settings/SettingsSection.vue'

const props = defineProps({
  readonly: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['dirty-change'])
const preferencesLoading = ref(false)
const preferencesSaving = ref(false)
const savingKey = ref('')
const preferencesLoaded = ref(false)
const preferencesError = ref('')
const retryAction = ref('load')
const preferenceSnapshot = ref({})
const preferences = reactive({
  inAppEnabled: true,
  emailSecurityAlerts: true,
  todoInAppEnabled: true
})

const notificationDirty = computed(
  () =>
    preferencesLoaded.value &&
    ['inAppEnabled', 'emailSecurityAlerts', 'todoInAppEnabled'].some(
      (key) => preferences[key] !== preferenceSnapshot.value[key]
    )
)

watch(notificationDirty, (dirty) => emit('dirty-change', dirty), { immediate: true })

function normalizePreferences(payload = {}) {
  return {
    inAppEnabled: payload.inAppEnabled !== false,
    emailSecurityAlerts: payload.emailSecurityAlerts !== false,
    todoInAppEnabled: payload.todoInAppEnabled !== false
  }
}

function errorMessage(error, fallback) {
  return error?.message || fallback
}

function applyPreferences(payload) {
  const next = normalizePreferences(payload)
  Object.assign(preferences, next)
  preferenceSnapshot.value = { ...next }
}

async function loadPreferences() {
  preferencesLoading.value = true
  preferencesError.value = ''
  try {
    applyPreferences(await getNotificationPreferences())
    preferencesLoaded.value = true
  } catch (error) {
    retryAction.value = 'load'
    preferencesError.value = errorMessage(error, '通知偏好加载失败，请重试')
  } finally {
    preferencesLoading.value = false
  }
}

async function savePreferences() {
  if (props.readonly || !notificationDirty.value) return
  preferencesSaving.value = true
  preferencesError.value = ''
  try {
    applyPreferences(await updateNotificationPreferences({ ...preferences }))
    ElMessage.success('通知偏好已保存')
  } catch (error) {
    retryAction.value = 'save'
    preferencesError.value = errorMessage(error, '通知偏好保存失败，请重试')
  } finally {
    preferencesSaving.value = false
  }
}

async function savePreference(key, value) {
  if (props.readonly || preferencesSaving.value) return
  const previous = preferenceSnapshot.value[key]
  preferences[key] = value
  preferencesSaving.value = true
  savingKey.value = key
  preferencesError.value = ''
  try {
    applyPreferences(await updateNotificationPreferences({ ...preferences }))
    ElMessage.success('设置已更新')
  } catch (error) {
    preferences[key] = previous
    retryAction.value = 'save'
    preferencesError.value = errorMessage(error, '通知偏好保存失败，请重试')
  } finally {
    preferencesSaving.value = false
    savingKey.value = ''
  }
}

async function retryPreferences() {
  if (retryAction.value === 'save') await savePreferences()
  else await loadPreferences()
}

onMounted(loadPreferences)
onBeforeUnmount(() => emit('dirty-change', false))
</script>

<template>
  <div class="account-preferences">
    <SettingsSection title="界面偏好" description="调整主题、密度与管理端显示习惯">
      <UiPreferencesPanel />
    </SettingsSection>

    <SettingsSection title="通知偏好" description="开关会立即保存，失败时自动恢复原值">
      <el-alert v-if="preferencesError" type="error" :closable="false" show-icon>
        <template #title>{{ preferencesError }}</template>
        <el-button
          link
          type="primary"
          :loading="preferencesLoading || preferencesSaving"
          @click="retryPreferences"
        >
          重试
        </el-button>
      </el-alert>

      <el-skeleton v-if="preferencesLoading && !preferencesLoaded" animated :rows="4" />
      <el-empty v-else-if="!preferencesLoaded" description="通知偏好暂不可用">
        <el-button type="primary" :loading="preferencesLoading" @click="loadPreferences">
          重新加载
        </el-button>
      </el-empty>
      <div v-else v-loading="preferencesLoading" class="account-preferences__notifications">
        <SettingsRow icon="Bell" title="站内通知" description="在管理端通知中心接收系统事件">
          <template #action>
            <el-switch
              :model-value="preferences.inAppEnabled"
              :loading="savingKey === 'inAppEnabled'"
              :disabled="readonly || preferencesSaving"
              @change="savePreference('inAppEnabled', $event)"
            />
          </template>
        </SettingsRow>
        <SettingsRow icon="Message" title="安全邮件" description="接收登录、密码和权限等安全事件">
          <template #action>
            <el-switch
              :model-value="preferences.emailSecurityAlerts"
              :loading="savingKey === 'emailSecurityAlerts'"
              :disabled="readonly || preferencesSaving"
              @change="savePreference('emailSecurityAlerts', $event)"
            />
          </template>
        </SettingsRow>
        <SettingsRow icon="List" title="待办提醒" description="在站内通知中显示需要处理的任务">
          <template #action>
            <el-switch
              :model-value="preferences.todoInAppEnabled"
              :loading="savingKey === 'todoInAppEnabled'"
              :disabled="readonly || preferencesSaving || !preferences.inAppEnabled"
              @change="savePreference('todoInAppEnabled', $event)"
            />
          </template>
        </SettingsRow>
      </div>
    </SettingsSection>
  </div>
</template>

<style scoped>
.account-preferences {
  display: grid;
  gap: 18px;
}

.account-preferences__notifications {
  display: grid;
  width: 100%;
}
</style>
