<script setup>
import UiPreferencesPanel from '@/components/common/UiPreferencesPanel.vue'

defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <el-drawer
    :model-value="modelValue"
    title="界面偏好"
    size="380px"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <UiPreferencesPanel />
  </el-drawer>
</template>
