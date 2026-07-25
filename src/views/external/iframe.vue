<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import PageContainer from '@/components/common/PageContainer.vue'

defineOptions({ name: 'ExternalIframePage' })

const route = useRoute()
const source = computed(() => route.meta.externalUrl || '')
</script>

<template>
  <PageContainer :title="route.meta.title || '内嵌页面'" :card="false">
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
      :title="route.meta.title || '内嵌页面'"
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
