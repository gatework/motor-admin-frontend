<script setup>
import { computed, nextTick, onBeforeUnmount, onErrorCaptured, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import HeaderBar from '@/layouts/components/HeaderBar.vue'
import MultiTabs from '@/layouts/components/MultiTabs.vue'
import SidebarMenu from '@/layouts/components/SidebarMenu.vue'
import { appSettings } from '@/settings'
import { useAppStore } from '@/stores/app'
import { useAccessStore } from '@/stores/access'
import { useSettingsStore } from '@/stores/settings'
import { useTabsStore } from '@/stores/tabs'
import { filterMenuNodes, findNodePath, nodeNavigationPath } from '@/utils/tree'

const route = useRoute()
const app = useAppStore()
const access = useAccessStore()
const settings = useSettingsStore()
const tabs = useTabsStore()
const routeError = ref(null)
const mainRef = ref()
const contentRef = ref()

const menus = computed(() => filterMenuNodes(access.menus))
const transitionName = computed(() => route.meta?.transitionName || settings.transitionName)
const activeMenuPath = computed(() => {
  const target = route.meta?.activePath || route.path
  const exactPath = findNodePath(menus.value, (node) => nodeNavigationPath(node) === target)
  if (exactPath.length) return exactPath
  return findNodePath(menus.value, (node) => {
    const path = nodeNavigationPath(node)
    return path && target.startsWith(`${path}/`)
  })
})
const activeRoot = computed(() => activeMenuPath.value[0] || null)
const sidebarMenus = computed(() => {
  if (settings.isTopLayout && !app.isMobile) return []
  if (settings.isMixLayout && activeRoot.value?.children?.length) return activeRoot.value.children
  return menus.value
})
const showSidebar = computed(
  () =>
    (!settings.isTopLayout || app.isMobile) &&
    !app.contentFullscreen &&
    sidebarMenus.value.length > 0
)
const showMobileMask = computed(() => showSidebar.value && app.isMobile && app.mobileSidebarOpen)

function handleResize() {
  app.setDevice(window.innerWidth)
}

function reloadRouteView() {
  window.location.reload()
}

watch(
  () => route.fullPath,
  () => {
    routeError.value = null
    nextTick(() => {
      for (const container of [mainRef.value, contentRef.value]) {
        if (!container) continue
        container.scrollTop = 0
        container.scrollLeft = 0
      }
    })
  }
)

onErrorCaptured((error, _instance, info) => {
  console.error('[layout] route component render failed', {
    path: route.fullPath,
    info,
    error
  })
  routeError.value = error
  return false
})

onMounted(() => {
  handleResize()
  document.body.classList.add('has-app-layout')
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  document.body.classList.remove('has-app-layout')
  window.removeEventListener('resize', handleResize)
})
</script>

<template>
  <div
    :class="[
      'basic-layout',
      {
        'basic-layout--collapsed': app.sidebarCollapsed,
        'basic-layout--mobile-open': app.mobileSidebarOpen,
        'basic-layout--content-fullscreen': app.contentFullscreen,
        'basic-layout--no-sidebar': !showSidebar,
        'basic-layout--fixed-header': settings.fixedHeader,
        [`basic-layout--${settings.layoutMode}`]: true
      }
    ]"
    :style="{ '--layout-tabs-height': settings.showTabs ? 'var(--tabs-height)' : '0px' }"
  >
    <aside v-if="showSidebar" class="basic-layout__sidebar">
      <div class="basic-layout__brand">
        <span v-if="settings.showLogo" class="basic-layout__logo">M</span>
        <strong v-if="!app.sidebarCollapsed">{{ appSettings.brandText }}</strong>
      </div>
      <SidebarMenu :menus="sidebarMenus" />
    </aside>
    <button
      v-if="showMobileMask"
      type="button"
      class="basic-layout__mask"
      aria-label="关闭菜单"
      @click="app.collapseSidebar(true)"
    />

    <section ref="mainRef" class="basic-layout__main">
      <HeaderBar :menus="menus" />
      <MultiTabs v-if="settings.showTabs" />
      <div ref="contentRef" class="basic-layout__content">
        <el-result
          v-if="routeError"
          class="basic-layout__route-error"
          icon="error"
          title="页面渲染失败"
          sub-title="页面组件运行时发生异常，请刷新后重试。"
        >
          <template #extra>
            <el-button type="primary" @click="reloadRouteView">刷新页面</el-button>
          </template>
        </el-result>
        <RouterView v-else v-slot="{ Component, route: viewRoute }">
          <Transition
            v-if="Component"
            :name="transitionName === 'none' ? '' : `page-${transitionName}`"
          >
            <KeepAlive :include="tabs.cachedComponentNames">
              <component :is="Component" :key="`${viewRoute.fullPath}:${tabs.refreshKey}`" />
            </KeepAlive>
          </Transition>
          <el-result
            v-else
            class="basic-layout__route-error"
            icon="warning"
            title="页面没有正常加载"
            sub-title="路由组件暂时不可用，请刷新后重试。"
          >
            <template #extra>
              <el-button type="primary" @click="reloadRouteView">刷新页面</el-button>
            </template>
          </el-result>
        </RouterView>
        <footer v-if="settings.showFooter && !app.contentFullscreen" class="basic-layout__footer">
          <span>{{ appSettings.copyright }}</span>
          <span>{{ appSettings.footerText }}</span>
          <a
            v-for="link in appSettings.footerLinks"
            :key="link.href"
            :href="link.href"
            target="_blank"
            rel="noreferrer"
          >
            {{ link.label }}
          </a>
          <span v-if="appSettings.caseNumber">{{ appSettings.caseNumber }}</span>
        </footer>
      </div>
    </section>
  </div>
</template>

<style scoped>
.basic-layout {
  display: grid;
  width: 100%;
  max-width: 100vw;
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  overflow: hidden;
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  background: var(--app-bg);
}

.basic-layout--collapsed {
  grid-template-columns: var(--sidebar-collapsed-width) minmax(0, 1fr);
}

.basic-layout--content-fullscreen .basic-layout__sidebar,
.basic-layout--content-fullscreen :deep(.header-bar),
.basic-layout--content-fullscreen :deep(.multi-tabs) {
  display: none;
}

.basic-layout--no-sidebar,
.basic-layout--content-fullscreen {
  grid-template-columns: minmax(0, 1fr);
}

.basic-layout__sidebar {
  display: grid;
  height: 100%;
  min-height: 0;
  grid-template-rows: var(--header-height) minmax(0, 1fr);
  overflow: hidden;
  border-right: 1px solid var(--border-color);
  background: var(--sidebar-bg);
  color: var(--text-color);
}

.basic-layout__brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 16px;
  border-bottom: 1px solid var(--border-color);
  background: color-mix(in srgb, var(--card-bg) 82%, transparent);
}

.basic-layout__logo {
  display: grid;
  width: 32px;
  height: 32px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 10px;
  background: linear-gradient(
    145deg,
    color-mix(in srgb, var(--primary-color) 78%, white),
    var(--primary-color)
  );
  box-shadow: 0 5px 12px color-mix(in srgb, var(--primary-color) 22%, transparent);
  color: #fff;
  font-weight: 700;
}

.basic-layout__brand strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text-color);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.basic-layout__main {
  min-width: 0;
  display: flex;
  width: 100%;
  max-width: 100%;
  height: 100%;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  flex-direction: column;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}

.basic-layout__mask {
  display: none;
}

.basic-layout__content {
  width: 100%;
  min-width: 0;
  flex: 0 0 auto;
  min-height: calc(100% - var(--header-height) - var(--layout-tabs-height));
  overflow-x: hidden;
  overflow-y: visible;
  padding: 24px;
}

.basic-layout--fixed-header .basic-layout__main {
  overflow: hidden;
}

.basic-layout--fixed-header .basic-layout__content {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}

.basic-layout--content-fullscreen .basic-layout__content {
  min-height: 100%;
}

.basic-layout__route-error {
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  background: var(--card-bg);
}

.basic-layout--fixed-header :deep(.header-bar) {
  position: sticky;
  z-index: 20;
  top: 0;
}

.basic-layout--fixed-header :deep(.multi-tabs) {
  position: sticky;
  z-index: 19;
  top: var(--header-height);
}

.basic-layout__footer {
  display: flex;
  min-height: 40px;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px 14px;
  padding: 24px 16px 4px;
  color: var(--muted-text);
  font-size: 12px;
}

.basic-layout__footer a {
  color: var(--primary-color);
}

@media (max-width: 767px) {
  .basic-layout,
  .basic-layout--collapsed {
    display: block;
  }

  .basic-layout--no-sidebar,
  .basic-layout--content-fullscreen {
    grid-template-columns: minmax(0, 1fr);
  }

  .basic-layout__sidebar {
    position: fixed;
    z-index: 1000;
    inset: 0 auto 0 0;
    width: var(--sidebar-width);
    transform: translateX(-100%);
    transition: transform 0.18s ease;
  }

  .basic-layout--mobile-open .basic-layout__sidebar {
    transform: translateX(0);
  }

  .basic-layout__mask {
    position: fixed;
    z-index: 999;
    inset: 0;
    display: block;
    border: 0;
    background: rgba(15, 23, 42, 0.42);
  }

  .basic-layout__content {
    padding: 12px;
  }
}
</style>
