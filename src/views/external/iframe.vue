<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import PageContainer from '@/components/common/PageContainer.vue'
import { useAccessStore } from '@/stores/access'

defineOptions({ name: 'ExternalIframePage' })

const route = useRoute()
const access = useAccessStore()

function findMenu(nodes, key) {
  for (const node of nodes || []) {
    if (node.key === key) return node
    const child = findMenu(node.children, key)
    if (child) return child
  }
  return null
}

const menu = computed(() => findMenu(access.menus, String(route.params.menuKey || '')))
const source = computed(() => menu.value?.path || '')
</script>

<template>
  <PageContainer :title="menu?.meta?.title || menu?.name || '内嵌页面'" :card="false">
    <el-alert
      v-if="!source"
      type="error"
      :closable="false"
      title="内嵌页面地址不可用，请联系管理员检查菜单配置。"
    />
    <iframe
      v-else
      class="external-iframe"
      :src="source"
      :title="menu?.meta?.title || menu?.name || '内嵌页面'"
      sandbox="allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-scripts"
      referrerpolicy="strict-origin-when-cross-origin"
    />
  </PageContainer>
</template>

<style scoped>
.external-iframe {
  display: block;
  width: 100%;
  min-height: calc(100vh - var(--header-height) - var(--tabs-height) - 130px);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--card-bg);
}
</style>
