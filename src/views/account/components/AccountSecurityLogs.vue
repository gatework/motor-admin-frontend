<script setup>
import { onMounted } from 'vue'

import { getSecurityLogs } from '@/api/account'
import CopyText from '@/components/common/CopyText.vue'
import DataTable from '@/components/crud/DataTable.vue'
import { useCrud } from '@/composables/useCrud'
import { formatDateTime, statusTagType } from '@/utils/format'

const crud = useCrud({
  listApi: getSecurityLogs,
  defaultQuery: {},
  defaultPageSize: 20,
  pagination: false
})

const columns = [
  { prop: 'username', label: '用户名', minWidth: 140 },
  { prop: 'ip', label: 'IP', minWidth: 140, slot: 'ip' },
  { prop: 'status', label: '状态', width: 90, slot: 'status' },
  { prop: 'failureReason', label: '失败原因', minWidth: 180 },
  {
    prop: 'loggedAt',
    label: '登录时间',
    minWidth: 180,
    formatter: (row) => formatDateTime(row.loggedAt)
  }
]

onMounted(crud.loadData)
</script>

<template>
  <DataTable
    :columns="columns"
    :data="crud.table.items"
    :loading="crud.table.loading"
    :error="crud.table.error"
    :pagination="false"
    mobile-title="username"
    :mobile-subtitle="(row) => formatDateTime(row.loggedAt)"
    :mobile-fields="[
      { prop: 'ip', label: 'IP', slot: 'ip' },
      { prop: 'status', label: '状态', slot: 'status' },
      { prop: 'failureReason', label: '失败原因' },
      { prop: 'loggedAt', label: '登录时间', formatter: (row) => formatDateTime(row.loggedAt) }
    ]"
    table-key="account-security-logs"
    @reload="crud.reload"
  >
    <template #title>最近安全日志</template>
    <template #ip="{ row }">
      <CopyText :value="row.ip" />
    </template>
    <template #status="{ row }">
      <el-tag :type="statusTagType(row.status)">
        {{ row.status === 'success' ? '成功' : '失败' }}
      </el-tag>
    </template>
  </DataTable>
</template>
