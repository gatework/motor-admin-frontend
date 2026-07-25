<script setup>
import { computed, ref } from 'vue'
import { ElMessageBox } from 'element-plus'

import IconRenderer from '@/components/common/IconRenderer.vue'
import { useOperationAccess } from '@/composables/useOperationAccess'

const props = defineProps({
  row: {
    type: Object,
    required: true
  },
  actions: {
    type: Array,
    default: () => []
  },
  maxVisible: {
    type: Number,
    default: 3
  }
})

const operationAccess = useOperationAccess()
const loadingKey = ref('')

function valueOf(value, row) {
  return typeof value === 'function' ? value(row) : value
}

function actionKey(action) {
  return action.key || valueOf(action.label, props.row)
}

function actionLabel(action) {
  return valueOf(action.label, props.row)
}

function decisionFor(action) {
  return operationAccess.resolve({
    operation: valueOf(action.operation, props.row),
    pageKey: valueOf(action.pageKey, props.row),
    row: props.row,
    visible: valueOf(action.visible ?? true, props.row),
    disabled: valueOf(action.disabled, props.row),
    disabledReason: valueOf(action.disabledReason, props.row)
  })
}

function isDanger(action) {
  return Boolean(valueOf(action.danger, props.row))
}

const visibleActions = computed(() =>
  props.actions.filter((action) => decisionFor(action).visible)
)

const primaryActions = computed(() => visibleActions.value.slice(0, props.maxVisible))
const moreActions = computed(() => visibleActions.value.slice(props.maxVisible))

function isDisabled(action) {
  return decisionFor(action).disabled
}

function disabledReason(action) {
  return decisionFor(action).reason
}

function isLoading(action) {
  return loadingKey.value === actionKey(action) || Boolean(valueOf(action.loading, props.row))
}

async function runAction(action) {
  if (isDisabled(action)) return
  const confirm = valueOf(action.confirm, props.row)
  if (confirm) {
    try {
      await ElMessageBox.confirm(confirm, action.confirmTitle || '操作确认', {
        type: isDanger(action) ? 'warning' : 'info',
        confirmButtonText: action.confirmButtonText || '确定',
        cancelButtonText: action.cancelButtonText || '取消'
      })
    } catch {
      return
    }
  }
  loadingKey.value = actionKey(action)
  try {
    await action.onClick?.(props.row)
  } finally {
    loadingKey.value = ''
  }
}
</script>

<template>
  <div class="table-action">
    <el-tooltip
      v-for="action in primaryActions"
      :key="actionKey(action)"
      :content="disabledReason(action) || actionLabel(action)"
      :disabled="!isDisabled(action) && !action.tooltip"
      placement="top"
    >
      <el-button
        link
        :type="isDanger(action) ? 'danger' : action.type || 'primary'"
        :loading="isLoading(action)"
        :disabled="isDisabled(action)"
        @click="runAction(action)"
      >
        <IconRenderer v-if="action.icon && !isLoading(action)" :name="action.icon" />
        {{ actionLabel(action) }}
      </el-button>
    </el-tooltip>

    <el-dropdown v-if="moreActions.length" trigger="click" @command="runAction">
      <el-button link type="primary">
        更多
        <el-icon><ArrowDown /></el-icon>
      </el-button>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item
            v-for="action in moreActions"
            :key="actionKey(action)"
            :command="action"
            :disabled="isDisabled(action)"
            :title="disabledReason(action)"
          >
            <span :class="{ 'table-action__danger': isDanger(action) }">{{
              actionLabel(action)
            }}</span>
          </el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </div>
</template>

<style scoped>
.table-action {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
}

.table-action :deep(.el-button + .el-button),
.table-action :deep(.el-dropdown) {
  margin-left: 0;
}

.table-action__danger {
  color: var(--el-color-danger);
}
</style>
