<script setup>
defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: '详情'
  },
  size: {
    type: String,
    default: '680px'
  },
  loading: {
    type: Boolean,
    default: false
  },
  error: {
    type: null,
    default: null
  }
})

const emit = defineEmits(['update:modelValue', 'reload'])
</script>

<template>
  <el-drawer
    class="detail-drawer"
    :model-value="modelValue"
    :title="title"
    :size="`min(${size}, calc(100vw - 24px))`"
    :close-on-click-modal="!loading"
    destroy-on-close
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div v-loading="loading" class="detail-drawer__body">
      <el-alert v-if="error" type="error" :closable="false" show-icon title="详情加载失败">
        <template #default>
          <el-button link type="primary" @click="emit('reload')">重试</el-button>
        </template>
      </el-alert>
      <slot v-else />
    </div>
  </el-drawer>
</template>

<style scoped>
.detail-drawer__body {
  min-height: 96px;
}

:global(.detail-drawer .el-drawer__header) {
  min-height: 58px;
  margin-bottom: 0;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-color);
  color: var(--text-color);
  font-weight: 650;
}

:global(.detail-drawer .el-drawer__body) {
  padding: 18px 20px 24px;
}
</style>
