<script setup>
/* eslint-disable vue/no-mutating-props */
import { computed, ref } from 'vue'

import IconRenderer from '@/components/common/IconRenderer.vue'

const props = defineProps({
  model: {
    type: Object,
    required: true
  },
  fields: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  },
  disabled: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['search', 'reset'])

const expanded = ref(false)
const normalFields = computed(() =>
  props.fields.filter((field) => !field.advanced || expanded.value)
)
const hasAdvanced = computed(() => props.fields.some((field) => field.advanced))

function optionsFor(field) {
  return typeof field.options === 'function' ? field.options() : field.options || []
}

function onDateRangeChange(field, value) {
  const [startKey, endKey] = field.rangeKeys || []
  if (!startKey || !endKey) return
  props.model[startKey] = value?.[0] || ''
  props.model[endKey] = value?.[1] || ''
}

function dateRangeValue(field) {
  const [startKey, endKey] = field.rangeKeys || []
  return startKey && endKey && props.model[startKey] && props.model[endKey]
    ? [props.model[startKey], props.model[endKey]]
    : []
}
</script>

<template>
  <el-form class="search-form" :model="model" @keyup.enter="emit('search')">
    <div class="search-form__grid">
      <el-form-item v-for="field in normalFields" :key="field.key" :label="field.label">
        <slot v-if="field.type === 'custom'" :name="`search-${field.key}`" :field="field" />
        <el-select
          v-else-if="field.type === 'select'"
          v-model="model[field.key]"
          clearable
          filterable
          v-bind="field.props"
        >
          <el-option
            v-for="option in optionsFor(field)"
            :key="option.value ?? option.label ?? option"
            :label="option.label ?? option"
            :value="option.value ?? option"
          />
        </el-select>
        <el-tree-select
          v-else-if="field.type === 'treeSelect'"
          v-model="model[field.key]"
          clearable
          check-strictly
          :data="optionsFor(field)"
          v-bind="field.props"
        />
        <el-input-number
          v-else-if="field.type === 'inputNumber'"
          v-model="model[field.key]"
          clearable
          controls-position="right"
          v-bind="field.props"
        />
        <el-date-picker
          v-else-if="field.type === 'dateRange'"
          :model-value="dateRangeValue(field)"
          type="datetimerange"
          range-separator="至"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
          value-format="YYYY-MM-DD HH:mm:ss"
          v-bind="field.props"
          @update:model-value="onDateRangeChange(field, $event)"
        />
        <el-input
          v-else
          v-model="model[field.key]"
          clearable
          :placeholder="field.placeholder || field.props?.placeholder"
          v-bind="field.props"
        />
      </el-form-item>

      <div class="search-form__actions">
        <el-button type="primary" :loading="loading" :disabled="disabled" @click="emit('search')">
          <IconRenderer name="Search" />
          查询
        </el-button>
        <el-button :disabled="disabled || loading" @click="emit('reset')">
          <IconRenderer name="RefreshLeft" />
          重置
        </el-button>
        <el-button v-if="hasAdvanced" text @click="expanded = !expanded">
          {{ expanded ? '收起' : '高级筛选' }}
          <IconRenderer :name="expanded ? 'ArrowUp' : 'ArrowDown'" />
        </el-button>
      </div>
    </div>
  </el-form>
</template>

<style scoped>
.search-form {
  margin-bottom: 12px;
  padding: var(--space-3) var(--space-4) var(--space-1);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--card-bg);
  box-shadow: var(--surface-shadow);
}

.search-form__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(196px, 1fr));
  gap: 2px var(--space-3);
  align-items: end;
}

.search-form :deep(.el-form-item) {
  margin-bottom: 8px;
}

.search-form :deep(.el-select),
.search-form :deep(.el-input),
.search-form :deep(.el-input-number),
.search-form :deep(.el-date-editor),
.search-form :deep(.el-tree-select) {
  width: 100%;
}

.search-form__actions {
  display: flex;
  min-height: 32px;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

@media (max-width: 767px) {
  .search-form {
    padding: 10px;
  }

  .search-form__grid {
    grid-template-columns: 1fr;
  }
}
</style>
