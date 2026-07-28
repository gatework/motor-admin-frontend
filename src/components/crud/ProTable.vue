<script setup>
import { computed } from 'vue'

import DataTable from '@/components/crud/DataTable.vue'
import ExportButton from '@/components/crud/ExportButton.vue'
import OperationButton from '@/components/common/OperationButton.vue'
import SearchForm from '@/components/crud/SearchForm.vue'
import TableAction from '@/components/crud/TableAction.vue'
import { useOperationAccess } from '@/composables/useOperationAccess'

const props = defineProps({
  crud: {
    type: Object,
    required: true
  },
  columns: {
    type: Array,
    default: () => []
  },
  searchFields: {
    type: Array,
    default: () => []
  },
  toolbarActions: {
    type: Array,
    default: () => []
  },
  rowActions: {
    type: Array,
    default: () => []
  },
  rowActionLimit: {
    type: Number,
    default: 3
  },
  exportConfig: {
    type: Object,
    default: null
  },
  tableTitle: {
    type: String,
    default: ''
  },
  tableKey: {
    type: String,
    default: ''
  },
  rowKey: {
    type: String,
    default: 'id'
  },
  actionColumnWidth: {
    type: [String, Number],
    default: 160
  },
  showIndex: {
    type: Boolean,
    default: true
  },
  showSelection: {
    type: Boolean,
    default: false
  },
  showPagination: {
    type: Boolean,
    default: true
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

async function runToolbar(action) {
  if (valueOf(action.disabled)) return
  await action.onClick?.()
}

function valueOf(value, row) {
  return typeof value === 'function' ? value(row) : value
}

const operationAccess = useOperationAccess()
const authorizedRowActions = computed(() =>
  props.rowActions.filter((action) => {
    if (typeof action.operation !== 'function') {
      return operationAccess.can(action.operation, action.pageKey)
    }
    return props.crud.table.items.some(
      (row) =>
        operationAccess.resolve({
          operation: action.operation(row),
          pageKey: valueOf(action.pageKey),
          row,
          visible: valueOf(action.visible, row) ?? true
        }).visible
    )
  })
)
</script>

<template>
  <div class="pro-table">
    <SearchForm
      v-if="searchFields.length"
      :model="crud.query"
      :fields="searchFields"
      :loading="crud.table.loading"
      @search="crud.search"
      @reset="crud.reset"
    >
      <template v-for="(_, name) in $slots" :key="name" #[name]="slotProps">
        <slot :name="name" v-bind="slotProps" />
      </template>
    </SearchForm>

    <DataTable
      :columns="columns"
      :data="crud.table.items"
      :loading="crud.table.loading"
      :error="crud.table.error"
      :pagination="showPagination && crud.pagination"
      :page="crud.table.page"
      :page-size="crud.table.pageSize"
      :total="crud.table.total"
      :table-key="tableKey"
      :row-key="rowKey"
      :show-index="showIndex"
      :show-selection="showSelection"
      :action-column-width="actionColumnWidth"
      :table-props="tableProps"
      :mobile-title="mobileTitle"
      :mobile-subtitle="mobileSubtitle"
      :mobile-fields="mobileFields"
      @reload="crud.reload"
      @size-change="crud.handleSizeChange"
      @current-change="crud.handlePageChange"
      @selection-change="crud.handleSelectionChange"
      @sort-change="crud.handleSortChange"
    >
      <template #title>{{ tableTitle }}</template>
      <template #toolbar>
        <OperationButton
          v-for="action in toolbarActions.filter((item) => valueOf(item.visible) !== false)"
          :key="action.key || action.label"
          :operation="action.operation"
          :page-key="action.pageKey"
          :type="action.type || 'default'"
          :icon="action.icon"
          :loading="Boolean(valueOf(action.loading))"
          :disabled="Boolean(valueOf(action.disabled))"
          :disabled-reason="valueOf(action.disabledReason) || ''"
          @click="runToolbar(action)"
        >
          {{ action.label }}
        </OperationButton>
        <ExportButton
          v-if="exportConfig"
          :request="exportConfig.request"
          :operation="exportConfig.operation"
          :page-key="exportConfig.pageKey"
          :file-name="exportConfig.fileName"
          :params="crud.exportParams()"
        />
      </template>

      <template
        v-for="column in columns.filter((item) => item.slot)"
        :key="column.slot"
        #[column.slot]="slotProps"
      >
        <slot :name="column.slot" v-bind="slotProps" />
      </template>

      <template v-if="authorizedRowActions.length" #actions="{ row }">
        <TableAction :row="row" :actions="authorizedRowActions" :max-visible="rowActionLimit" />
      </template>
      <template v-if="authorizedRowActions.length" #mobile-actions="{ row }">
        <TableAction :row="row" :actions="authorizedRowActions" :max-visible="rowActionLimit" />
      </template>
    </DataTable>
  </div>
</template>

<style scoped>
.pro-table {
  display: grid;
  width: 100%;
  min-width: 0;
  gap: 12px;
}
</style>
