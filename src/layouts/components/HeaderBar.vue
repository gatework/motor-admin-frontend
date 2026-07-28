<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { updateAccount } from '@/api/account'
import IconRenderer from '@/components/common/IconRenderer.vue'
import { useI18n } from '@/i18n'
import BreadcrumbBar from '@/layouts/components/BreadcrumbBar.vue'
import MenuSearch from '@/layouts/components/MenuSearch.vue'
import MenuTreeNode from '@/layouts/components/MenuTreeNode.vue'
import UiSettingsDrawer from '@/layouts/components/UiSettingsDrawer.vue'
import { endSession } from '@/services/session'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { useTabsStore } from '@/stores/tabs'
import { useUserStore } from '@/stores/user'
import { findNodePath, nodeNavigationPath } from '@/utils/tree'

const props = defineProps({
  menus: { type: Array, default: () => [] }
})

const { t } = useI18n()
const router = useRouter()
const route = useRoute()
const app = useAppStore()
const auth = useAuthStore()
const settings = useSettingsStore()
const tabs = useTabsStore()
const user = useUserStore()
const settingsVisible = ref(false)
const fullscreenActive = ref(false)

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
  const target = firstMenuPath(root)
  if (target && target !== route.path) router.push(target)
}

function refreshPage() {
  tabs.refresh()
}

async function toggleBrowserFullscreen() {
  if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.()
  else await document.exitFullscreen?.()
}

function syncFullscreenState() {
  fullscreenActive.value = Boolean(document.fullscreenElement)
}

async function logout() {
  try {
    await auth.logout()
  } finally {
    endSession()
    await router.replace('/login')
  }
}

async function changeLocale(locale) {
  const previousLocale = settings.locale
  settings.setLocale(locale)
  try {
    user.setProfile(await updateAccount({ locale }))
  } catch (error) {
    settings.setLocale(previousLocale)
    throw error
  }
}

function menuTitle(item) {
  const key = item?.meta?.i18nKey
  return key ? t(key, item.meta?.title || item.name) : item.meta?.title || item.name
}

onMounted(() => {
  syncFullscreenState()
  document.addEventListener('fullscreenchange', syncFullscreenState)
})

onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', syncFullscreenState)
})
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
      <el-dropdown trigger="click" @command="changeLocale">
        <el-button text :aria-label="t('common.language')">
          <el-icon><Guide /></el-icon>
          <span>{{ settings.locale === 'en' ? 'EN' : '中' }}</span>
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
      <el-button text aria-label="刷新当前页" @click="refreshPage">
        <el-icon><Refresh /></el-icon>
      </el-button>
      <el-button
        v-if="settings.showFullscreen"
        text
        aria-label="浏览器全屏"
        @click="toggleBrowserFullscreen"
      >
        <el-icon><FullScreen v-if="!fullscreenActive" /><Aim v-else /></el-icon>
      </el-button>
      <el-button text aria-label="切换主题" @click="settings.toggleTheme">
        <el-icon><Moon v-if="!settings.isDark" /><Sunny v-else /></el-icon>
      </el-button>
      <el-button text aria-label="界面偏好" @click="settingsVisible = true">
        <el-icon><Setting /></el-icon>
      </el-button>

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
}

.header-bar__left,
.header-bar__right {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 4px;
}

.header-bar__left {
  flex: 1;
}

.header-bar__menu {
  min-width: 0;
  flex: 1;
  border-bottom: 0;
  background: transparent;
}

.header-bar__user {
  display: inline-flex;
  height: 38px;
  align-items: center;
  gap: 8px;
  border: 0;
  border-radius: 10px;
  padding: 0 7px;
  background: transparent;
  color: var(--text-color);
  cursor: pointer;
}

.header-bar__user:hover {
  background: var(--surface-hover);
}

@media (max-width: 767px) {
  .header-bar__menu,
  .header-bar__user span {
    display: none;
  }
}
</style>
