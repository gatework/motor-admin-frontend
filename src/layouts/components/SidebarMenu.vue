<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import MenuTreeNode from '@/layouts/components/MenuTreeNode.vue'
import MenuSearch from '@/layouts/components/MenuSearch.vue'
import { useAppStore } from '@/stores/app'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps({
  menus: {
    type: Array,
    default: () => []
  }
})

const route = useRoute()
const app = useAppStore()
const settings = useSettingsStore()

const activePath = computed(() => route.meta?.activePath || route.path)
</script>

<template>
  <div :class="['sidebar-menu-wrap', { 'sidebar-menu-wrap--collapsed': app.sidebarCollapsed }]">
    <MenuSearch :menus="menus" :collapsed="app.sidebarCollapsed" />
    <el-menu
      class="sidebar-menu"
      :default-active="activePath"
      :collapse="app.sidebarCollapsed"
      :collapse-transition="false"
      :unique-opened="settings.sidebarUniqueOpened"
      :popper-offset="10"
      :show-timeout="120"
      :hide-timeout="160"
      popper-class="sidebar-menu-popper"
      background-color="transparent"
      text-color="var(--sidebar-text)"
      active-text-color="var(--sidebar-active-text)"
      router
    >
      <MenuTreeNode v-for="item in props.menus" :key="item.key || item.path" :item="item" />
    </el-menu>
  </div>
</template>

<style scoped>
.sidebar-menu-wrap {
  display: grid;
  grid-template-rows: auto 1fr;
  height: 100%;
  gap: 12px;
  padding: 14px 12px;
  overflow: hidden;
}

.sidebar-menu {
  --el-menu-base-level-padding: 11px;
  --el-menu-icon-width: 20px;
  --el-menu-hover-bg-color: var(--surface-hover);
  --el-menu-item-height: 44px;
  width: 100%;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  border-right: 0;
  scrollbar-color: color-mix(in srgb, var(--sidebar-text) 24%, transparent) transparent;
  scrollbar-width: thin;
}

.sidebar-menu :deep(.el-menu-item),
.sidebar-menu :deep(.el-sub-menu__title) {
  width: 100%;
  height: 44px;
  margin-bottom: 4px;
  border-radius: 10px;
  color: var(--sidebar-text);
  font-weight: 500;
  line-height: 44px;
  transition:
    background-color 0.16s ease,
    color 0.16s ease;
}

.sidebar-menu :deep(.el-menu-item > .el-icon),
.sidebar-menu :deep(.el-sub-menu__title > .el-icon:first-child) {
  width: 20px;
  height: 20px;
  flex: 0 0 20px;
  margin-right: 12px;
  font-size: 18px;
}

.sidebar-menu :deep(.el-menu-item.is-active) {
  position: relative;
  background: color-mix(in srgb, var(--primary-color) 7%, var(--card-bg));
  color: var(--sidebar-active-text);
  font-weight: 650;
}

.sidebar-menu :deep(.el-menu-item.is-active::before) {
  position: absolute;
  top: 50%;
  left: 3px;
  width: 3px;
  height: 18px;
  border-radius: 999px;
  background: var(--primary-color);
  content: '';
  transform: translateY(-50%);
}

.sidebar-menu :deep(.el-sub-menu.is-active > .el-sub-menu__title) {
  background: transparent;
  color: var(--text-color);
  font-weight: 650;
}

.sidebar-menu :deep(.el-sub-menu.is-active > .el-sub-menu__title > .el-icon:first-child) {
  color: var(--primary-color);
}

.sidebar-menu :deep(.el-sub-menu .el-menu) {
  position: relative;
  margin: 2px 0 6px;
  background: transparent;
}

.sidebar-menu :deep(.el-sub-menu > .el-menu::before) {
  position: absolute;
  top: 4px;
  bottom: 6px;
  left: 22px;
  width: 1px;
  background: var(--border-color);
  content: '';
}

.sidebar-menu :deep(.el-sub-menu .el-menu-item) {
  height: 38px;
  margin-bottom: 2px;
  border-radius: 8px;
  color: var(--muted-text);
  font-size: 13px;
  line-height: 38px;
}

.sidebar-menu :deep(.el-sub-menu .el-menu-item > .el-icon) {
  width: 16px;
  height: 16px;
  flex: 0 0 16px;
  margin-right: 10px;
  color: var(--subtle-text);
  font-size: 15px;
}

.sidebar-menu :deep(.el-sub-menu .el-menu-item.is-active > .el-icon) {
  color: var(--primary-color);
}

.sidebar-menu :deep(.el-sub-menu .el-menu-item.is-active::before) {
  left: 21px;
  width: 2px;
}

.sidebar-menu :deep(.el-menu-item:hover),
.sidebar-menu :deep(.el-sub-menu__title:hover) {
  color: var(--text-color);
}

.sidebar-menu :deep(.el-sub-menu__icon-arrow) {
  color: var(--subtle-text);
}

.sidebar-menu-wrap--collapsed {
  justify-items: center;
}

.sidebar-menu-wrap--collapsed .sidebar-menu.el-menu--collapse {
  --el-menu-base-level-padding: 12px;
  --el-menu-icon-width: 20px;
  width: 44px;
}

.sidebar-menu-wrap--collapsed :deep(.menu-search__button) {
  display: flex;
  margin-inline: auto;
}

.sidebar-menu-wrap--collapsed .sidebar-menu :deep(> .el-menu-item),
.sidebar-menu-wrap--collapsed .sidebar-menu :deep(> .el-sub-menu > .el-sub-menu__title) {
  width: 44px;
  justify-content: center;
  padding: 0 !important;
}

.sidebar-menu-wrap--collapsed .sidebar-menu :deep(.el-menu-item > .el-icon),
.sidebar-menu-wrap--collapsed .sidebar-menu :deep(.el-sub-menu__title > .el-icon:first-child) {
  margin-right: 0;
}

.sidebar-menu-wrap--collapsed .sidebar-menu :deep(> .el-sub-menu.is-active > .el-sub-menu__title) {
  background: color-mix(in srgb, var(--primary-color) 7%, var(--card-bg));
  color: var(--sidebar-active-text);
}

:global(.sidebar-menu-popper.el-popper) {
  overflow: hidden;
  border: 1px solid var(--border-color) !important;
  border-radius: 12px !important;
  background: var(--card-bg) !important;
  box-shadow: 0 18px 44px rgb(16 24 40 / 16%) !important;
}

:global(.sidebar-menu-popper .el-menu--popup-container) {
  padding: 0;
  border-radius: 12px;
  background: var(--card-bg);
}

:global(.sidebar-menu-popper .el-menu--popup) {
  --el-menu-bg-color: var(--card-bg);
  --el-menu-hover-bg-color: var(--surface-hover);
  --el-menu-text-color: var(--sidebar-text);
  --el-menu-active-color: var(--sidebar-active-text);
  min-width: 176px;
  max-height: min(420px, calc(100vh - 32px));
  overflow-y: auto;
  padding: 6px;
  background: var(--card-bg) !important;
}

:global(.sidebar-menu-popper .el-menu-item),
:global(.sidebar-menu-popper .el-sub-menu__title) {
  height: 38px;
  margin: 2px 0;
  border-radius: 7px;
  padding: 0 12px !important;
  color: var(--sidebar-text) !important;
  line-height: 38px;
}

:global(.sidebar-menu-popper .el-menu-item > .el-icon),
:global(.sidebar-menu-popper .el-sub-menu__title > .el-icon:first-child) {
  width: 18px;
  height: 18px;
  flex: 0 0 18px;
  margin-right: 10px;
  font-size: 16px;
}

:global(.sidebar-menu-popper .el-menu-item:hover),
:global(.sidebar-menu-popper .el-sub-menu__title:hover) {
  background: var(--surface-hover) !important;
  color: var(--text-color) !important;
}

:global(.sidebar-menu-popper .el-menu-item.is-active) {
  background: color-mix(in srgb, var(--primary-color) 7%, var(--card-bg)) !important;
  color: var(--sidebar-active-text) !important;
}

:global(.sidebar-menu-popper .el-sub-menu.is-active > .el-sub-menu__title) {
  background: transparent !important;
  color: var(--text-color) !important;
  font-weight: 650;
}

:global(.sidebar-menu-popper .el-sub-menu__icon-arrow) {
  right: 12px;
  color: var(--subtle-text);
}
</style>
