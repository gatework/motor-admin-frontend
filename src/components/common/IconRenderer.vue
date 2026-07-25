<script setup>
import { computed } from 'vue'

import { resolveIcon } from '@/icons'

const props = defineProps({
  name: {
    type: [String, Object],
    default: ''
  }
})

const icon = computed(() => resolveIcon(props.name))
</script>

<template>
  <el-icon v-if="icon">
    <component :is="icon" />
  </el-icon>
</template>
