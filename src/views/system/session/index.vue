<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'

import { listSessions, revokeSession, revokeUserSessions } from '@/api/system/sessions'
import CrudPage from '@/components/crud/CrudPage.vue'
import { useCrud } from '@/composables/useCrud'
import { useSessionTransition } from '@/composables/useSessionTransition'
import { formatDateTime } from '@/utils/format'

defineOptions({ name: 'SystemSessionPage' })

const route = useRoute()
const sessionTransition = useSessionTransition()
const crud = useCrud({
  listApi: listSessions,
  defaultQuery: { keyword: '', ip: '', status: 'active', userId: route.query.userId || '' }
})

const columns = [
  { prop: 'username', label: '用户', minWidth: 150 },
  { prop: 'ip', label: 'IP 地址', minWidth: 140 },
  { prop: 'userAgent', label: '客户端', minWidth: 260 },
  { prop: 'activeRole', label: '角色', minWidth: 120, slot: 'role' },
  { prop: 'lastUsedAt', label: '最近活动', minWidth: 170, slot: 'lastUsedAt' },
  { prop: 'expiresAt', label: '到期时间', minWidth: 170, slot: 'expiresAt' },
  { prop: 'active', label: '状态', width: 100, slot: 'status' }
]

const searchFields = [
  { key: 'keyword', label: '用户', props: { placeholder: '用户名/姓名' } },
  { key: 'ip', label: 'IP 地址' },
  {
    key: 'status',
    label: '状态',
    type: 'select',
    options: [
      { label: '在线', value: 'active' },
      { label: '已撤销', value: 'revoked' },
      { label: '已过期', value: 'expired' }
    ]
  }
]

const rowActions = [
  {
    key: 'revoke',
    label: '踢出会话',
    operation: 'terminate',
    danger: true,
    confirm: (row) => `确定踢出 ${row.username} 的当前会话？`,
    onClick: revokeOne
  },
  {
    key: 'revoke-user',
    label: '踢出该用户全部会话',
    operation: 'terminate',
    danger: true,
    confirm: (row) => `确定踢出用户 ${row.username} 的全部在线会话？`,
    onClick: revokeAll
  }
]

async function revokeOne(row) {
  const result = await revokeSession(row.id)
  ElMessage.success('会话已踢出')
  if (result.current) return leaveCurrentSession()
  await crud.reload()
}

async function revokeAll(row) {
  await revokeUserSessions(row.userId)
  ElMessage.success('该用户全部会话已踢出')
  if (row.current) return leaveCurrentSession()
  await crud.reload()
}

async function leaveCurrentSession() {
  await ElMessageBox.alert('当前会话已被撤销，请重新登录。', '会话已结束', { type: 'warning' })
  await sessionTransition.endSession('/login')
}

onMounted(crud.loadData)
</script>

<template>
  <CrudPage
    title="在线会话"
    description="查看登录设备并即时撤销单个会话或用户全部会话"
    :crud="crud"
    table-key="system-sessions"
    :columns="columns"
    :search-fields="searchFields"
    :row-actions="rowActions"
  >
    <template #role="{ row }">{{ row.activeRole?.name || '-' }}</template>
    <template #lastUsedAt="{ row }">{{ formatDateTime(row.lastUsedAt || row.issuedAt) }}</template>
    <template #expiresAt="{ row }">{{ formatDateTime(row.expiresAt) }}</template>
    <template #status="{ row }">
      <el-tag :type="row.active ? 'success' : 'info'">{{ row.active ? '在线' : '已失效' }}</el-tag>
    </template>
  </CrudPage>
</template>
