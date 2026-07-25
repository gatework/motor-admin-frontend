<script setup>
import { ElMessage } from 'element-plus'
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { useNotificationsStore } from '@/stores/notifications'
import { formatDateTime } from '@/utils/format'

const router = useRouter()
const notifications = useNotificationsStore()
const category = ref('')
const unreadOnly = ref(false)
const page = ref(1)
const pageSize = ref(20)
const loading = computed(() => notifications.loading)
const error = computed(() => notifications.error)
const unreadCount = computed(() => notifications.unreadCount)
const items = computed(() => notifications.items)
const total = computed(() => notifications.total)

async function load() {
  await notifications.load({
    page: page.value,
    pageSize: pageSize.value,
    category: category.value,
    unread: unreadOnly.value ? 'true' : undefined
  })
}

async function open(item) {
  const updated = await notifications.markRead(item)
  if (updated.targetPath) await router.push(updated.targetPath)
}

async function readAll() {
  await notifications.markAllRead()
  ElMessage.success('全部通知已标记为已读')
}

function changePageSize() {
  page.value = 1
  void load()
}

onMounted(load)
watch([category, unreadOnly], () => {
  page.value = 1
  load()
})
</script>

<template>
  <section class="account-notifications">
    <div class="account-notifications__toolbar">
      <el-select v-model="category" clearable placeholder="全部分类">
        <el-option label="系统" value="system" />
        <el-option label="安全" value="security" />
        <el-option label="待办" value="todo" />
      </el-select>
      <el-checkbox v-model="unreadOnly">仅未读</el-checkbox>
      <el-button :loading="loading" @click="load">刷新</el-button>
      <el-button :disabled="unreadCount === 0" @click="readAll">全部已读</el-button>
    </div>
    <el-alert v-if="error" type="error" :closable="false" title="通知加载失败"
      ><el-button link type="primary" @click="load">重试</el-button></el-alert
    >
    <el-skeleton v-if="loading && !items.length" animated :rows="6" />
    <el-empty v-else-if="!items.length" description="暂无通知" />
    <div v-else v-loading="loading" class="account-notifications__list">
      <button
        v-for="item in items"
        :key="item.id"
        type="button"
        class="account-notification"
        :class="{ 'account-notification--unread': item.unread }"
        @click="open(item)"
      >
        <span class="account-notification__title"><i v-if="item.unread" />{{ item.title }}</span>
        <span>{{ item.content }}</span>
        <small>{{ item.category }} · {{ formatDateTime(item.createdAt) }}</small>
      </button>
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        @current-change="load"
        @size-change="changePageSize"
      />
    </div>
  </section>
</template>

<style scoped>
.account-notifications {
  display: grid;
  gap: 16px;
}
.account-notifications__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.account-notifications__toolbar .el-select {
  width: 150px;
}
.account-notifications__list {
  display: grid;
  gap: 8px;
}
.account-notification {
  display: grid;
  gap: 6px;
  width: 100%;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 14px;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.account-notification:hover {
  border-color: var(--primary-color);
}
.account-notification--unread {
  background: color-mix(in srgb, var(--primary-color) 6%, var(--card-bg));
}
.account-notification__title {
  font-weight: 600;
}
.account-notification__title i {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 8px;
  border-radius: 50%;
  background: var(--primary-color);
}
.account-notification small {
  color: var(--muted-text);
}
</style>
