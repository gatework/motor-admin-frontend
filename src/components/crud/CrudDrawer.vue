<script setup>
import { ElMessageBox } from 'element-plus'
import { computed } from 'vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: ''
  },
  loading: {
    type: Boolean,
    default: false
  },
  size: {
    type: String,
    default: '640px'
  },
  confirmOnClose: {
    type: Boolean,
    default: true
  },
  dirty: {
    type: Boolean,
    default: false
  },
  submitDisabled: {
    type: Boolean,
    default: false
  },
  showFooter: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['update:modelValue', 'submit', 'close'])

const drawerSize = computed(() => `min(${props.size}, calc(100vw - 24px))`)

async function beforeClose(done) {
  if (props.loading) return
  if (props.confirmOnClose && props.dirty) {
    try {
      await ElMessageBox.confirm('当前内容尚未保存，确定关闭？', '未保存内容', {
        type: 'warning',
        confirmButtonText: '关闭',
        cancelButtonText: '继续编辑'
      })
    } catch {
      return
    }
  }
  emit('close')
  done()
}
</script>

<template>
  <el-drawer
    :model-value="modelValue"
    :title="title"
    :size="drawerSize"
    :close-on-click-modal="!loading"
    :before-close="beforeClose"
    destroy-on-close
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="crud-drawer__body">
      <slot />
    </div>
    <template v-if="showFooter" #footer>
      <div class="crud-drawer__footer">
        <el-button :disabled="loading" @click="beforeClose(() => emit('update:modelValue', false))">
          取消
        </el-button>
        <el-button
          type="primary"
          :loading="loading"
          :disabled="loading || submitDisabled"
          @click="emit('submit')"
        >
          保存
        </el-button>
      </div>
    </template>
  </el-drawer>
</template>

<style scoped>
.crud-drawer__body {
  padding-bottom: 16px;
}

.crud-drawer__footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: var(--space-3);
  border-top: 1px solid var(--border-color);
}
</style>
