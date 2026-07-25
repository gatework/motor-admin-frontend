<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import IconRenderer from '@/components/common/IconRenderer.vue'
import { useI18n } from '@/i18n'
import { nodeNavigationPath } from '@/utils/tree'

const props = defineProps({
  item: {
    type: Object,
    required: true
  }
})
const { t } = useI18n()
const route = useRoute()

const visibleChildren = computed(() =>
  (props.item.children || []).filter((child) => child.type !== 'action' && !child.meta?.hideInMenu)
)
const hasChildren = computed(() => visibleChildren.value.length > 0)
const navigationPath = computed(() => nodeNavigationPath(props.item))
const index = computed(() => navigationPath.value || String(props.item.key))
const title = computed(() => {
  const fallback = props.item.meta?.title || props.item.name
  return props.item.meta?.i18nKey ? t(props.item.meta.i18nKey, fallback) : fallback
})

function openExternalLink() {
  window.open(props.item.path, '_blank', 'noopener,noreferrer')
}
</script>

<template>
  <el-sub-menu v-if="hasChildren" :index="index">
    <template #title>
      <IconRenderer :name="item.meta?.icon" />
      <span>{{ title }}</span>
    </template>
    <MenuTreeNode v-for="child in visibleChildren" :key="child.key || child.path" :item="child" />
  </el-sub-menu>
  <el-menu-item v-else-if="item.type === 'page' || item.type === 'iframe'" :index="navigationPath">
    <IconRenderer :name="item.meta?.icon" />
    <span>{{ title }}</span>
  </el-menu-item>
  <el-menu-item
    v-else-if="item.type === 'link'"
    :index="`external-link-${item.key}`"
    :route="{ path: route.fullPath }"
    @click="openExternalLink"
  >
    <IconRenderer :name="item.meta?.icon" />
    <span>{{ title }}</span>
    <el-icon><TopRight /></el-icon>
  </el-menu-item>
</template>
