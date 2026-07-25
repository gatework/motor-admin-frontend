<script setup>
import { computed, useAttrs } from 'vue'

import IconRenderer from '@/components/common/IconRenderer.vue'
import { useOperationAccess } from '@/composables/useOperationAccess'

const props = defineProps({
  operation: { type: String, required: true },
  pageKey: { type: String, default: '' },
  row: { type: Object, default: null },
  icon: { type: [String, Object], default: '' },
  loading: { type: Boolean, default: false },
  visible: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
  disabledReason: { type: String, default: '' }
})

defineOptions({ inheritAttrs: false })
defineEmits(['click'])

const attrs = useAttrs()
const access = useOperationAccess()
const decision = computed(() => access.resolve(props))
</script>

<template>
  <el-tooltip
    v-if="decision.visible && decision.disabled && decision.reason"
    :content="decision.reason"
    placement="top"
  >
    <span class="operation-button">
      <el-button
        v-bind="attrs"
        :loading="loading"
        :disabled="decision.disabled"
        @click="$emit('click', $event)"
      >
        <IconRenderer v-if="icon && !loading" :name="icon" />
        <slot />
      </el-button>
    </span>
  </el-tooltip>
  <el-button
    v-else-if="decision.visible"
    v-bind="attrs"
    :loading="loading"
    :disabled="decision.disabled"
    @click="$emit('click', $event)"
  >
    <IconRenderer v-if="icon && !loading" :name="icon" />
    <slot />
  </el-button>
</template>

<style scoped>
.operation-button {
  display: inline-flex;
}
</style>
