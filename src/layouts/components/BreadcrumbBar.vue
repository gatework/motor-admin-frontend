<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { useAccessStore } from '@/stores/access'
import { findNodePath, nodeNavigationPath } from '@/utils/tree'

const route = useRoute()
const access = useAccessStore()
const breadcrumbs = computed(() => {
  const target = route.meta?.activePath || route.path
  const navigationPath = findNodePath(
    access.menus,
    (node) => nodeNavigationPath(node) === target
  )
    .filter((node) => !node.meta?.hideInBreadcrumb)
    .map((node) => ({
      title: node.meta?.title || node.name,
      path: nodeNavigationPath(node) || node.key
    }))

  if (navigationPath.length) return navigationPath
  return route.matched
    .filter((item) => item.meta?.title && !item.meta?.hideInBreadcrumb)
    .map((item) => ({ title: item.meta.title, path: item.path }))
})
</script>

<template>
  <el-breadcrumb class="breadcrumb-bar">
    <el-breadcrumb-item v-for="item in breadcrumbs" :key="item.path">
      {{ item.title }}
    </el-breadcrumb-item>
  </el-breadcrumb>
</template>

<style scoped>
.breadcrumb-bar {
  min-width: 0;
}

@media (max-width: 767px) {
  .breadcrumb-bar {
    display: none;
  }
}
</style>
