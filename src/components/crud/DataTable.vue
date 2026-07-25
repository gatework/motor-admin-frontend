<script setup>
import { computed, ref, watch } from 'vue'

import CopyText from '@/components/common/CopyText.vue'
import IconRenderer from '@/components/common/IconRenderer.vue'
import { useSettingsStore } from '@/stores/settings'
import { readJsonStorage, writeJsonStorage } from '@/utils/storage'

const props = defineProps({
  columns: {
    type: Array,
    default: () => []
  },
  data: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  },
  error: {
    type: null,
    default: null
  },
  pagination: {
    type: Boolean,
    default: true
  },
  page: {
    type: Number,
    default: 1
  },
  pageSize: {
    type: Number,
    default: 20
  },
  total: {
    type: Number,
    default: 0
  },
  tableKey: {
    type: String,
    default: ''
  },
  rowKey: {
    type: String,
    default: 'id'
  },
  showIndex: {
    type: Boolean,
    default: true
  },
  showSelection: {
    type: Boolean,
    default: false
  },
  showToolbar: {
    type: Boolean,
    default: true
  },
  actionColumnWidth: {
    type: [String, Number],
    default: 160
  },
  tableProps: {
    type: Object,
    default: () => ({})
  },
  mobileTitle: {
    type: [String, Function],
    default: ''
  },
  mobileSubtitle: {
    type: [String, Function],
    default: ''
  },
  mobileFields: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits([
  'reload',
  'size-change',
  'current-change',
  'selection-change',
  'sort-change'
])

const settings = useSettingsStore()
const fullscreen = ref(false)
const localSize = ref(settings.tableSize)
const columnStorageKey = computed(() =>
  props.tableKey ? `motor-admin-table-columns:${props.tableKey}` : ''
)
const hiddenColumns = ref([])

watch(
  columnStorageKey,
  (key) => {
    hiddenColumns.value = key ? readJsonStorage(localStorage, key, []) || [] : []
  },
  { immediate: true }
)

watch(
  () => settings.tableSize,
  (size) => {
    localSize.value = size
  }
)

const visibleColumns = computed(() =>
  props.columns.filter((column) => !hiddenColumns.value.includes(column.prop || column.key))
)

const hideableColumns = computed(() => props.columns.filter((column) => column.hideable !== false))

function toggleColumn(column, checked) {
  const key = column.prop || column.key
  if (!key) return
  if (!checked && visibleColumns.value.length <= 1) return
  hiddenColumns.value = checked
    ? hiddenColumns.value.filter((item) => item !== key)
    : [...new Set([...hiddenColumns.value, key])]
  if (columnStorageKey.value)
    writeJsonStorage(localStorage, columnStorageKey.value, hiddenColumns.value)
}

function isLastVisibleColumn(column) {
  return isColumnVisible(column) && visibleColumns.value.length <= 1
}

function isColumnVisible(column) {
  return !hiddenColumns.value.includes(column.prop || column.key)
}

function displayValue(row, field) {
  if (typeof field === 'function') return field(row)
  return field ? row[field] : ''
}

function emptySafeValue(value) {
  return value === null || value === undefined || value === '' ? '-' : value
}

function cellValue(row, column) {
  if (column.formatter) return column.formatter(row, column)
  return emptySafeValue(row[column.prop])
}

function cardTitle(row) {
  return (
    displayValue(row, props.mobileTitle) ||
    row.name ||
    row.username ||
    row.code ||
    `#${row[props.rowKey]}`
  )
}

function cardSubtitle(row) {
  return displayValue(row, props.mobileSubtitle)
}

function handleSize(size) {
  emit('size-change', size)
}

function handlePage(page) {
  emit('current-change', page)
}
</script>

<template>
  <section
    :class="[
      'data-table',
      {
        'data-table--fullscreen': fullscreen,
        'data-table--has-mobile': mobileFields.length
      }
    ]"
  >
    <div v-if="showToolbar || $slots.toolbar" class="data-table__toolbar">
      <div class="data-table__title">
        <slot name="title" />
      </div>
      <div class="data-table__tools">
        <slot name="toolbar" />
        <el-tooltip content="刷新" placement="top">
          <el-button circle :disabled="loading" @click="emit('reload')">
            <IconRenderer name="Refresh" />
          </el-button>
        </el-tooltip>
        <el-select v-model="localSize" class="data-table__size" @change="settings.setTableSize">
          <el-option label="默认" value="default" />
          <el-option label="宽松" value="large" />
          <el-option label="紧凑" value="small" />
        </el-select>
        <el-popover v-if="hideableColumns.length" trigger="click" width="220">
          <template #reference>
            <el-button circle>
              <IconRenderer name="Grid" />
            </el-button>
          </template>
          <div class="data-table__columns">
            <el-checkbox
              v-for="column in hideableColumns"
              :key="column.prop || column.key"
              :model-value="isColumnVisible(column)"
              :disabled="isLastVisibleColumn(column)"
              @change="toggleColumn(column, $event)"
            >
              {{ column.label }}
            </el-checkbox>
          </div>
        </el-popover>
        <el-tooltip content="表格最大化" placement="top">
          <el-button circle @click="fullscreen = !fullscreen">
            <IconRenderer :name="fullscreen ? 'FullScreen' : 'Rank'" />
          </el-button>
        </el-tooltip>
      </div>
    </div>

    <el-alert
      v-if="error"
      class="data-table__error"
      type="error"
      show-icon
      :closable="false"
      title="列表加载失败"
    >
      <template #default>
        <el-button class="data-table__retry" link type="primary" @click="emit('reload')"
          >重试</el-button
        >
      </template>
    </el-alert>

    <div v-if="mobileFields.length" class="data-table__mobile">
      <el-skeleton v-if="loading" animated :rows="4" />
      <el-empty v-if="!loading && !data.length" description="暂无数据" />
      <article v-for="row in loading ? [] : data" :key="row[rowKey]" class="data-table__card">
        <div class="data-table__card-header">
          <div>
            <strong>{{ cardTitle(row) }}</strong>
            <p v-if="cardSubtitle(row)">{{ cardSubtitle(row) }}</p>
          </div>
          <slot name="mobile-actions" :row="row" />
        </div>
        <dl>
          <template v-for="field in mobileFields" :key="field.prop">
            <dt>{{ field.label }}</dt>
            <dd>
              <slot v-if="field.slot" :name="field.slot" :row="row" :column="field" />
              <template v-else>
                {{ field.formatter ? field.formatter(row) : emptySafeValue(row[field.prop]) }}
              </template>
            </dd>
          </template>
        </dl>
      </article>
    </div>

    <el-table
      v-loading="loading"
      class="data-table__desktop"
      :data="data"
      :row-key="rowKey"
      :size="localSize"
      border
      stripe
      v-bind="tableProps"
      @selection-change="emit('selection-change', $event)"
      @sort-change="emit('sort-change', $event)"
    >
      <el-table-column v-if="showSelection" type="selection" width="46" fixed="left" />
      <el-table-column v-if="showIndex" type="index" label="#" width="58" fixed="left" />
      <el-table-column
        v-for="column in visibleColumns"
        :key="column.prop || column.key"
        :prop="column.prop"
        :label="column.label"
        :width="column.width"
        :min-width="column.minWidth"
        :fixed="column.fixed"
        :sortable="column.sortable"
        :show-overflow-tooltip="column.showOverflowTooltip !== false"
      >
        <template #default="{ row, $index }">
          <slot
            v-if="column.slot"
            :name="column.slot"
            :row="row"
            :column="column"
            :index="$index"
          />
          <CopyText v-else-if="column.copyable" :value="row[column.prop]" />
          <span v-else>{{ cellValue(row, column) }}</span>
        </template>
      </el-table-column>
      <el-table-column v-if="$slots.actions" label="操作" :width="actionColumnWidth" fixed="right">
        <template #default="{ row, $index }">
          <slot name="actions" :row="row" :index="$index" />
        </template>
      </el-table-column>
      <template #empty>
        <slot name="empty">
          <el-empty description="暂无数据" />
        </slot>
      </template>
    </el-table>

    <el-pagination
      v-if="pagination"
      class="data-table__pagination"
      background
      layout="total, sizes, prev, pager, next, jumper"
      :current-page="page"
      :page-size="pageSize"
      :page-sizes="[10, 20, 50, 100]"
      :total="total"
      @size-change="handleSize"
      @current-change="handlePage"
    />
  </section>
</template>

<style scoped>
.data-table {
  width: 100%;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--card-bg);
  box-shadow: var(--surface-shadow);
}

.data-table--fullscreen {
  position: fixed;
  z-index: 2000;
  inset: 12px;
  overflow: auto;
  padding: 12px;
}

.data-table__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 14px;
  border-bottom: 1px solid var(--border-color);
}

.data-table__title {
  min-width: 0;
  font-weight: 650;
}

.data-table__tools {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.data-table__size {
  width: 92px;
}

.data-table__columns {
  display: grid;
  gap: 6px;
}

.data-table__error {
  margin: 12px;
}

.data-table__retry {
  margin-left: 8px;
}

.data-table__mobile {
  display: none;
}

.data-table__pagination {
  display: flex;
  max-width: 100%;
  flex-wrap: wrap;
  justify-content: flex-end;
  overflow-x: auto;
  padding: 12px;
}

.data-table__desktop {
  width: 100% !important;
  max-width: 100%;
}

@media (max-width: 767px) {
  .data-table__toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .data-table--has-mobile .data-table__desktop {
    display: none;
  }

  .data-table--has-mobile .data-table__mobile {
    display: grid;
    gap: 10px;
    padding: 10px;
  }

  .data-table:not(.data-table--has-mobile) {
    overflow-x: auto;
  }

  .data-table__card {
    border: 1px solid var(--border-color);
    border-radius: 8px;
    padding: 10px;
  }

  .data-table__card-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }

  .data-table__card-header p {
    margin: 4px 0 0;
    color: var(--muted-text);
  }

  .data-table__card dl {
    display: grid;
    grid-template-columns: 88px 1fr;
    gap: 6px 8px;
    margin: 10px 0 0;
  }

  .data-table__card dt {
    color: var(--muted-text);
  }

  .data-table__card dd {
    min-width: 0;
    margin: 0;
    overflow-wrap: anywhere;
  }

  .data-table__pagination {
    justify-content: flex-start;
    overflow-x: auto;
  }
}
</style>
