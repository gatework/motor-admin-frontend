<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { updateAccount } from '@/api/account'
import IconRenderer from '@/components/common/IconRenderer.vue'
import { useI18n } from '@/i18n'
import BreadcrumbBar from '@/layouts/components/BreadcrumbBar.vue'
import MenuTreeNode from '@/layouts/components/MenuTreeNode.vue'
import MenuSearch from '@/layouts/components/MenuSearch.vue'
import UiSettingsDrawer from '@/layouts/components/UiSettingsDrawer.vue'
import { stopImpersonation } from '@/api/system/users'
import { useSessionTransition } from '@/composables/useSessionTransition'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { useNotificationsStore } from '@/stores/notifications'
import { useSettingsStore } from '@/stores/settings'
import { useTabsStore } from '@/stores/tabs'
import { useUserStore } from '@/stores/user'
import { formatDateTime } from '@/utils/format'
import { findNodePath, nodeNavigationPath } from '@/utils/tree'

const props = defineProps({
  menus: {
    type: Array,
    default: () => []
  }
})

const { t } = useI18n()

const router = useRouter()
const route = useRoute()
const app = useAppStore()
const auth = useAuthStore()
const notificationStore = useNotificationsStore()
const settings = useSettingsStore()
const tabs = useTabsStore()
const user = useUserStore()
const sessionTransition = useSessionTransition()
const settingsVisible = ref(false)
const switchingRole = ref(false)
const readAllLoading = ref(false)
const fullscreenActive = ref(false)

const roleOptions = computed(() => user.availableRoles || [])
const notifications = computed(() => notificationStore.items.slice(0, 8))
const unreadCount = computed(() => notificationStore.unreadCount)
const notificationsLoading = computed(() => notificationStore.loading)
const hasUnreadNotifications = computed(() => unreadCount.value > 0)
const activeMenuPath = computed(() => {
  const target = route.meta?.activePath || route.path
  const exactPath = findNodePath(props.menus, (node) => nodeNavigationPath(node) === target)
  if (exactPath.length) return exactPath
  return findNodePath(props.menus, (node) => {
    const path = nodeNavigationPath(node)
    return path && target.startsWith(`${path}/`)
  })
})
const topMenuActive = computed(() => {
  if (settings.isMixLayout) return firstMenuPath(activeMenuPath.value[0]) || route.path
  return route.meta?.activePath || route.path
})

function firstMenuPath(node) {
  if (!node) return ''
  if (['page', 'iframe'].includes(node.type)) return nodeNavigationPath(node)
  if (node.type === 'link' && node.key) return `external-link-${node.key}`
  for (const child of node.children || []) {
    const path = firstMenuPath(child)
    if (path) return path
  }
  return node.path || ''
}

function topMenuIndex(item) {
  return settings.isMixLayout ? firstMenuPath(item) : nodeNavigationPath(item) || String(item.key)
}

function handleTopMenuSelect(index) {
  if (!settings.isMixLayout) return
  const root = props.menus.find((item) => topMenuIndex(item) === index)
  const targetNode = firstNavigableNode(root)
  if (targetNode?.type === 'link') {
    window.open(targetNode.path, '_blank', 'noopener,noreferrer')
    return
  }
  const target = firstMenuPath(root)
  if (target && target !== route.path) router.push(target)
}

function firstNavigableNode(node) {
  if (!node) return null
  if (['page', 'iframe', 'link'].includes(node.type)) return node
  for (const child of node.children || []) {
    const target = firstNavigableNode(child)
    if (target) return target
  }
  return null
}

async function loadNotifications() {
  if (user.isImpersonating) return
  try {
    await notificationStore.load({ page: 1, pageSize: 8 })
  } catch (error) {
    console.error('[notifications] load failed', error)
  }
}

async function openNotification(notification) {
  if (!notification?.id) return
  const updated = await notificationStore.markRead(notification)
  if (updated?.targetPath) router.push(updated.targetPath)
}

async function markAllNotificationsRead() {
  readAllLoading.value = true
  try {
    await notificationStore.markAllRead()
  } finally {
    readAllLoading.value = false
  }
}

function refreshPage() {
  tabs.refresh()
}

async function toggleBrowserFullscreen() {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen?.()
  } else {
    await document.exitFullscreen?.()
  }
}

function syncFullscreenState() {
  fullscreenActive.value = Boolean(document.fullscreenElement)
}

async function handleRoleChange(roleId) {
  if (!roleId || roleId === user.activeRole?.id) return
  switchingRole.value = true
  try {
    const result = await auth.switchRole(roleId)
    await sessionTransition.afterTokenSwitch(result)
  } finally {
    switchingRole.value = false
  }
}

async function exitImpersonation() {
  await stopImpersonation()
  const accessToken = await auth.refreshAccessTokenWithoutAuthorization()
  await sessionTransition.afterTokenSwitch({ accessToken })
}

async function logout() {
  try {
    await auth.logout()
  } finally {
    await sessionTransition.endSession('/login')
  }
}

async function changeLocale(locale) {
  if (user.isImpersonating) return
  const previousLocale = settings.locale
  settings.setLocale(locale)
  if (auth.accessToken) {
    try {
      const profile = await updateAccount({ locale })
      user.setProfile(profile)
    } catch (error) {
      settings.setLocale(previousLocale)
      throw error
    }
  }
}

function menuTitle(item) {
  const key = item?.meta?.i18nKey
  return key ? t(key, item.meta?.title || item.name) : item.meta?.title || item.name
}

onMounted(() => {
  if (!user.isImpersonating) {
    notificationStore.loadUnreadCount().catch(() => {})
    notificationStore.startPolling()
  }
  syncFullscreenState()
  document.addEventListener('fullscreenchange', syncFullscreenState)
})

onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', syncFullscreenState)
  notificationStore.stopPolling()
})

watch(
  () => user.isImpersonating,
  (isImpersonating) => {
    if (isImpersonating) {
      notificationStore.clear()
    } else {
      notificationStore.loadUnreadCount().catch(() => {})
      notificationStore.startPolling()
    }
  }
)
</script>

<template>
  <header class="header-bar">
    <div class="header-bar__left">
      <el-button
        v-if="!settings.isTopLayout || app.isMobile"
        text
        aria-label="折叠菜单"
        @click="app.toggleSidebar"
      >
        <el-icon><Fold v-if="!app.sidebarCollapsed" /><Expand v-else /></el-icon>
      </el-button>
      <BreadcrumbBar v-if="settings.showBreadcrumb" />
      <el-menu
        v-if="settings.isTopLayout || settings.isMixLayout"
        class="header-bar__menu"
        mode="horizontal"
        :default-active="topMenuActive"
        ellipsis
        :router="!settings.isMixLayout"
        @select="handleTopMenuSelect"
      >
        <template v-if="settings.isMixLayout">
          <el-menu-item
            v-for="item in menus"
            :key="item.key || item.path"
            :index="topMenuIndex(item)"
          >
            <IconRenderer :name="item.meta?.icon" />
            <span>{{ menuTitle(item) }}</span>
          </el-menu-item>
        </template>
        <template v-else>
          <MenuTreeNode v-for="item in menus" :key="item.key || item.path" :item="item" />
        </template>
      </el-menu>
    </div>

    <div class="header-bar__right">
      <el-dropdown
        class="header-bar__language"
        trigger="click"
        :disabled="user.isImpersonating"
        @command="changeLocale"
      >
        <el-button text :aria-label="t('common.language')">
          <el-icon><Guide /></el-icon>
          <span class="header-bar__locale">{{ settings.locale === 'en' ? 'EN' : '中' }}</span>
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="zh-CN" :disabled="settings.locale === 'zh-CN'">
              {{ t('common.chinese') }}
            </el-dropdown-item>
            <el-dropdown-item command="en" :disabled="settings.locale === 'en'">
              {{ t('common.english') }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <MenuSearch v-if="settings.showGlobalSearch" :menus="menus" compact placement="bottom-end" />
      <el-popover
        v-if="!user.isImpersonating"
        placement="bottom-end"
        :width="360"
        trigger="click"
        popper-class="notification-popover"
        @show="loadNotifications"
      >
        <template #reference>
          <el-badge :value="unreadCount" :max="99" :hidden="!hasUnreadNotifications">
            <el-button text aria-label="通知">
              <el-icon><Bell /></el-icon>
            </el-button>
          </el-badge>
        </template>

        <div class="notifications-panel">
          <div class="notifications-panel__header">
            <strong>通知</strong>
            <el-button
              text
              size="small"
              :loading="readAllLoading"
              :disabled="!hasUnreadNotifications"
              @click="markAllNotificationsRead"
            >
              全部已读
            </el-button>
          </div>

          <div v-loading="notificationsLoading" class="notifications-panel__body">
            <el-empty
              v-if="!notificationsLoading && notifications.length === 0"
              description="暂无通知"
              :image-size="80"
            />
            <button
              v-for="notification in notifications"
              :key="notification.id"
              type="button"
              class="notification-item"
              :class="{ 'notification-item--unread': notification.unread }"
              @click="openNotification(notification)"
            >
              <span class="notification-item__title">
                <span v-if="notification.unread" class="notification-item__dot" />
                {{ notification.title }}
              </span>
              <span class="notification-item__content">{{ notification.content }}</span>
              <span class="notification-item__meta">
                {{ notification.category || 'system' }} ·
                {{ formatDateTime(notification.createdAt) }}
              </span>
            </button>
          </div>
        </div>
      </el-popover>
      <el-tooltip content="刷新当前页" placement="bottom">
        <el-button text aria-label="刷新当前页" @click="refreshPage">
          <el-icon><Refresh /></el-icon>
        </el-button>
      </el-tooltip>
      <el-tooltip v-if="settings.showFullscreen" content="浏览器全屏" placement="bottom">
        <el-button text aria-label="浏览器全屏" @click="toggleBrowserFullscreen">
          <el-icon><FullScreen v-if="!fullscreenActive" /><Aim v-else /></el-icon>
        </el-button>
      </el-tooltip>
      <el-dropdown trigger="click" @command="settings.setTableSize">
        <el-tooltip content="表格密度" placement="bottom">
          <el-button text aria-label="表格密度">
            <el-icon><Operation /></el-icon>
          </el-button>
        </el-tooltip>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="default" :disabled="settings.tableSize === 'default'">
              默认
            </el-dropdown-item>
            <el-dropdown-item command="large" :disabled="settings.tableSize === 'large'">
              宽松
            </el-dropdown-item>
            <el-dropdown-item command="small" :disabled="settings.tableSize === 'small'">
              紧凑
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <el-tooltip content="主题" placement="bottom">
        <el-button text aria-label="切换主题" @click="settings.toggleTheme">
          <el-icon><Moon v-if="!settings.isDark" /><Sunny v-else /></el-icon>
        </el-button>
      </el-tooltip>
      <el-tooltip content="界面偏好" placement="bottom">
        <el-button text aria-label="界面偏好" @click="settingsVisible = true">
          <el-icon><Setting /></el-icon>
        </el-button>
      </el-tooltip>

      <el-button v-if="user.isImpersonating" type="warning" plain @click="exitImpersonation">
        退出代入
      </el-button>

      <el-select
        v-if="roleOptions.length > 1"
        :model-value="user.activeRole?.id"
        class="header-bar__role"
        :loading="switchingRole"
        @change="handleRoleChange"
      >
        <el-option v-for="role in roleOptions" :key="role.id" :label="role.name" :value="role.id" />
      </el-select>

      <el-dropdown trigger="click">
        <button type="button" class="header-bar__user">
          <el-avatar :size="28" :src="user.profile?.avatarUrl">
            {{ user.displayName?.slice(0, 1) || 'U' }}
          </el-avatar>
          <span>{{ user.displayName || '用户' }}</span>
          <el-icon><ArrowDown /></el-icon>
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item @click="router.push('/account/profile')">个人中心</el-dropdown-item>
            <el-dropdown-item divided @click="logout">退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>

    <UiSettingsDrawer v-model="settingsVisible" />
  </header>
</template>

<style scoped>
.header-bar {
  display: flex;
  height: var(--header-height);
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 0 16px;
  border-bottom: 1px solid var(--border-color);
  background: color-mix(in srgb, var(--card-bg) 94%, transparent);
  box-shadow: 0 1px 0 rgb(16 24 40 / 0.015);
}

.header-bar__left,
.header-bar__right {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 4px;
}

.header-bar__left {
  flex: 1 1 auto;
}

.header-bar__right {
  flex: 0 0 auto;
  justify-content: flex-end;
}

.header-bar__menu {
  min-width: 0;
  flex: 1 1 auto;
  border-bottom: 0;
  background: transparent;
}

.header-bar__menu :deep(.el-menu-item),
.header-bar__menu :deep(.el-sub-menu__title) {
  height: var(--header-height);
}

.header-bar__role {
  width: 148px;
}

.header-bar__left > :deep(.el-button.is-text),
.header-bar__right :deep(.el-button.is-text) {
  min-width: 36px;
  height: 36px;
  margin: 0;
  border-radius: 10px;
  padding: 0 9px;
  color: var(--muted-text);
}

.header-bar__left > :deep(.el-button.is-text:hover),
.header-bar__right :deep(.el-button.is-text:hover) {
  background: var(--surface-hover);
  color: var(--text-color);
}

.header-bar__user {
  display: inline-flex;
  height: 38px;
  align-items: center;
  gap: 8px;
  border: 0;
  border-radius: 10px;
  padding: 0 7px 0 5px;
  background: transparent;
  color: var(--text-color);
  cursor: pointer;
  transition: background-color 0.16s ease;
}

.header-bar__user:hover {
  background: var(--surface-hover);
}

.header-bar__user span {
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notifications-panel {
  display: grid;
  gap: 10px;
}

.notifications-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.notifications-panel__body {
  min-height: 120px;
  max-height: 420px;
  overflow: auto;
}

.notification-item {
  display: grid;
  width: 100%;
  gap: 4px;
  border: 0;
  border-bottom: 1px solid var(--border-color);
  padding: 10px 0;
  background: transparent;
  color: var(--text-color);
  text-align: left;
  cursor: pointer;
}

.notification-item:last-child {
  border-bottom: 0;
}

.notification-item:hover .notification-item__title {
  color: var(--primary-color);
}

.notification-item__title {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 6px;
  font-weight: 600;
}

.notification-item__title,
.notification-item__content,
.notification-item__meta {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notification-item__content,
.notification-item__meta {
  color: var(--muted-text);
  font-size: 12px;
}

.notification-item__dot {
  width: 6px;
  height: 6px;
  flex: 0 0 auto;
  border-radius: 999px;
  background: var(--el-color-danger);
}

.notification-item--unread .notification-item__title {
  color: var(--text-color);
}

@media (max-width: 767px) {
  .header-bar__menu {
    display: none;
  }

  .header-bar__user span {
    display: none;
  }

  .header-bar__role {
    width: 98px;
  }
}
</style>
