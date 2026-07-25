<script setup>
import Sortable from 'sortablejs'
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { useTabsStore } from '@/stores/tabs'
import { useAppStore } from '@/stores/app'

const router = useRouter()
const tabs = useTabsStore()
const app = useAppStore()
const tabsRef = ref()
let sortable = null

function open(tab) {
  tabs.activePath = tab.fullPath
  tabs.persist()
  router.push(tab.fullPath)
}

function close(tab, event) {
  event?.stopPropagation()
  tabs.closeTab(tab.fullPath)
  router.push(tabs.activePath)
}

function command(commandValue) {
  const [action, fullPath] = commandValue.split('|')
  if (action === 'refresh') tabs.refresh()
  if (action === 'maximize') app.toggleContentFullscreen()
  if (action === 'pin') tabs.togglePinned(fullPath)
  if (action === 'close') tabs.closeTab(fullPath)
  if (action === 'closeOthers') tabs.closeOthers(fullPath)
  if (action === 'closeLeft') tabs.closeLeft(fullPath)
  if (action === 'closeRight') tabs.closeRight(fullPath)
  if (action === 'closeAll') tabs.closeAll()
  if (!['refresh', 'maximize'].includes(action)) router.push(tabs.activePath)
}

onMounted(() => {
  nextTick(() => {
    const el = tabsRef.value
    if (!el) return
    sortable = Sortable.create(el, {
      animation: 120,
      draggable: '.multi-tabs__item',
      onEnd(event) {
        tabs.moveTab(event.oldIndex, event.newIndex)
      }
    })
  })
})

onBeforeUnmount(() => {
  sortable?.destroy()
})
</script>

<template>
  <div class="multi-tabs">
    <div ref="tabsRef" class="multi-tabs__scroll">
      <el-dropdown
        v-for="tab in tabs.tabs"
        :key="tab.fullPath"
        trigger="contextmenu"
        @command="command"
      >
        <button
          type="button"
          :class="['multi-tabs__item', { active: tab.fullPath === tabs.activePath }]"
          @click="open(tab)"
          @auxclick.middle="close(tab, $event)"
        >
          <el-icon v-if="tab.pinned || tab.affixTab"><CollectionTag /></el-icon>
          <span>{{ tab.title }}</span>
          <el-icon
            v-if="!tab.affixTab && !tab.pinned"
            class="multi-tabs__close"
            @click="close(tab, $event)"
          >
            <Close />
          </el-icon>
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item :command="`refresh|${tab.fullPath}`">刷新</el-dropdown-item>
            <el-dropdown-item :command="`maximize|${tab.fullPath}`">
              {{ app.contentFullscreen ? '退出页面最大化' : '当前页面最大化' }}
            </el-dropdown-item>
            <el-dropdown-item v-if="!tab.affixTab" :command="`pin|${tab.fullPath}`">
              {{ tab.pinned ? '取消固定' : '固定标签' }}
            </el-dropdown-item>
            <el-dropdown-item
              v-if="!tab.affixTab && !tab.pinned"
              :command="`close|${tab.fullPath}`"
            >
              关闭当前
            </el-dropdown-item>
            <el-dropdown-item :command="`closeOthers|${tab.fullPath}`">关闭其他</el-dropdown-item>
            <el-dropdown-item :command="`closeLeft|${tab.fullPath}`">关闭左侧</el-dropdown-item>
            <el-dropdown-item :command="`closeRight|${tab.fullPath}`">关闭右侧</el-dropdown-item>
            <el-dropdown-item command="closeAll|all">关闭全部</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </div>
</template>

<style scoped>
.multi-tabs {
  height: var(--tabs-height);
  border-bottom: 1px solid var(--border-color);
  background: color-mix(in srgb, var(--app-bg) 76%, var(--card-bg));
}

.multi-tabs__scroll {
  display: flex;
  height: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 5px 14px;
  gap: 5px;
}

.multi-tabs__item {
  display: inline-flex;
  height: 30px;
  max-width: 220px;
  align-items: center;
  gap: 5px;
  border: 1px solid transparent;
  border-radius: 9px;
  padding: 0 10px;
  background: transparent;
  color: var(--muted-text);
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease,
    color 0.16s ease;
  white-space: nowrap;
}

.multi-tabs__item:hover {
  background: color-mix(in srgb, var(--card-bg) 72%, transparent);
  color: var(--text-color);
}

.multi-tabs__item.active {
  border-color: var(--border-color);
  background: var(--card-bg);
  box-shadow: 0 1px 3px rgb(16 24 40 / 0.06);
  color: var(--text-color);
  font-weight: 600;
}

.multi-tabs__item span {
  overflow: hidden;
  text-overflow: ellipsis;
}

.multi-tabs__close {
  font-size: 12px;
}
</style>
