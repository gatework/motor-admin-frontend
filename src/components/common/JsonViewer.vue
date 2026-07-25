<script setup>
import { ElMessage } from 'element-plus'
import { computed } from 'vue'

const props = defineProps({
  title: {
    type: String,
    default: 'JSON'
  },
  value: {
    type: null,
    default: null
  }
})

const content = computed(() => {
  if (typeof props.value === 'string') return props.value || '-'
  return JSON.stringify(props.value || {}, null, 2)
})

async function copy() {
  await navigator.clipboard?.writeText(content.value)
  ElMessage.success('已复制')
}
</script>

<template>
  <div class="json-viewer">
    <div class="json-viewer__toolbar">
      <span>{{ title }}</span>
      <el-button link type="primary" @click="copy">
        <el-icon><CopyDocument /></el-icon>
        复制
      </el-button>
    </div>
    <pre>{{ content }}</pre>
  </div>
</template>

<style scoped>
.json-viewer {
  overflow: hidden;
  border: 1px solid var(--border-color);
  border-radius: 8px;
}

.json-viewer__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-bottom: 1px solid var(--border-color);
  background: var(--app-bg);
  color: var(--muted-text);
}

.json-viewer pre {
  max-height: 320px;
  margin: 0;
  overflow: auto;
  padding: 12px;
  background: var(--card-bg);
  color: var(--text-color);
  font-size: 12px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
