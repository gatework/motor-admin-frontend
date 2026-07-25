<script setup>
import { ElMessage } from 'element-plus'
import { computed } from 'vue'

const props = defineProps({
  value: {
    type: [String, Number],
    default: ''
  },
  fallback: {
    type: String,
    default: '-'
  }
})

const displayValue = computed(() =>
  props.value === null || props.value === undefined || props.value === ''
    ? props.fallback
    : String(props.value)
)

async function copy() {
  if (displayValue.value === props.fallback) return
  await navigator.clipboard?.writeText(displayValue.value)
  ElMessage.success('已复制')
}
</script>

<template>
  <span class="copyable-text">
    <span class="copyable-text__value" :title="displayValue">{{ displayValue }}</span>
    <el-button v-if="displayValue !== fallback" link type="primary" aria-label="复制" @click="copy">
      <el-icon><CopyDocument /></el-icon>
    </el-button>
  </span>
</template>
