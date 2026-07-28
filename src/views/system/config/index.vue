<script setup>
import { ElMessage } from 'element-plus'
import { computed, onMounted, ref } from 'vue'

import { listConfigs, upsertConfig } from '@/api/system/configs'
import PageContainer from '@/components/common/PageContainer.vue'
import { useOperationAccess } from '@/composables/useOperationAccess'

defineOptions({ name: 'SystemConfigPage' })

const operationAccess = useOperationAccess()
const loading = ref(false)
const saving = ref(false)
const configs = ref([])
const activeKey = ref('')
const editor = ref('{}')
const activeConfig = computed(() => configs.value.find((item) => item.key === activeKey.value))

function select(config) {
  activeKey.value = config.key
  editor.value = JSON.stringify(config.value || {}, null, 2)
}

async function load() {
  loading.value = true
  try {
    configs.value = await listConfigs()
    if (!activeKey.value && configs.value.length) select(configs.value[0])
  } finally {
    loading.value = false
  }
}

async function save() {
  let value
  try {
    value = JSON.parse(editor.value)
  } catch {
    return ElMessage.error('配置内容必须是有效 JSON')
  }
  saving.value = true
  try {
    const updated = await upsertConfig(activeKey.value, value, activeConfig.value?.revision)
    const index = configs.value.findIndex((item) => item.key === updated.key)
    configs.value.splice(index, 1, updated)
    select(updated)
    ElMessage.success('配置已保存')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <PageContainer title="系统配置" description="仅保留验证码、限流与日志留存三组加密配置">
    <div v-loading="loading" class="config-page">
      <el-menu
        :default-active="activeKey"
        @select="(key) => select(configs.find((item) => item.key === key))"
      >
        <el-menu-item v-for="config in configs" :key="config.key" :index="config.key">
          {{ config.key }}
        </el-menu-item>
      </el-menu>
      <section v-if="activeConfig" class="config-page__editor">
        <el-input v-model="editor" type="textarea" :rows="18" spellcheck="false" />
        <el-button
          v-if="operationAccess.can('update')"
          type="primary"
          :loading="saving"
          @click="save"
        >
          保存配置
        </el-button>
      </section>
    </div>
  </PageContainer>
</template>

<style scoped>
.config-page {
  display: grid;
  grid-template-columns: minmax(220px, 280px) minmax(0, 1fr);
  gap: 20px;
}

.config-page__editor {
  display: grid;
  gap: 12px;
}

.config-page__editor :deep(textarea) {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

@media (max-width: 767px) {
  .config-page {
    grid-template-columns: 1fr;
  }
}
</style>
