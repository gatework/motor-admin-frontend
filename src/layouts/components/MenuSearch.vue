<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { flattenNavigationEntries } from '@/utils/tree'

const props = defineProps({
  menus: {
    type: Array,
    default: () => []
  },
  collapsed: {
    type: Boolean,
    default: false
  },
  compact: {
    type: Boolean,
    default: false
  },
  placement: {
    type: String,
    default: 'right-start'
  }
})

const router = useRouter()
const visible = ref(false)
const keyword = ref('')
const inputRef = ref()

const flatMenus = computed(() => flattenNavigationEntries(props.menus))
const matchedMenus = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  if (!query) return flatMenus.value.slice(0, 10)
  return flatMenus.value
    .filter((item) =>
      [item.title, item.path, item.displayPath, item.code]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    )
    .slice(0, 20)
})

watch(visible, (value) => {
  if (value) nextTick(() => inputRef.value?.focus?.())
})

function highlight(text) {
  const query = keyword.value.trim()
  if (!query) return [{ text, hit: false }]
  const index = text.toLowerCase().indexOf(query.toLowerCase())
  if (index < 0) return [{ text, hit: false }]
  return [
    { text: text.slice(0, index), hit: false },
    { text: text.slice(index, index + query.length), hit: true },
    { text: text.slice(index + query.length), hit: false }
  ].filter((item) => item.text)
}

function open(item) {
  visible.value = false
  keyword.value = ''
  if (item.type === 'link') {
    window.open(item.path, '_blank', 'noopener,noreferrer')
  } else {
    router.push(item.path)
  }
}

function openFirst() {
  if (matchedMenus.value[0]) open(matchedMenus.value[0])
}
</script>

<template>
  <el-popover
    v-model:visible="visible"
    :placement="placement"
    trigger="click"
    :width="collapsed ? 320 : 360"
    popper-class="menu-search-popper"
  >
    <template #reference>
      <el-button v-if="collapsed || compact" text class="menu-search__button" aria-label="搜索菜单">
        <el-icon><Search /></el-icon>
      </el-button>
      <el-input
        v-else
        v-model="keyword"
        clearable
        placeholder="搜索菜单"
        class="menu-search__input"
        @focus="visible = true"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
    </template>

    <div class="menu-search">
      <el-input
        ref="inputRef"
        v-model="keyword"
        clearable
        placeholder="输入菜单名称或路径"
        @keyup.enter="openFirst"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      <div class="menu-search__list">
        <button
          v-for="item in matchedMenus"
          :key="item.path"
          type="button"
          class="menu-search__item"
          @click="open(item)"
        >
          <span class="menu-search__title">
            <template v-for="part in highlight(item.title)" :key="`${item.path}-${part.text}`">
              <mark v-if="part.hit">{{ part.text }}</mark>
              <span v-else>{{ part.text }}</span>
            </template>
          </span>
          <span class="menu-search__path">{{ item.displayPath }}</span>
        </button>
        <el-empty v-if="!matchedMenus.length" description="没有匹配菜单" :image-size="80" />
      </div>
    </div>
  </el-popover>
</template>

<style scoped>
.menu-search__input {
  width: 100%;
}

.menu-search__button {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  color: var(--sidebar-text);
}

.menu-search__input :deep(.el-input__wrapper) {
  min-height: 38px;
  border: 1px solid var(--border-color);
  background: var(--card-bg);
  box-shadow: 0 1px 2px rgb(16 24 40 / 0.03);
}

.menu-search__input :deep(.el-input__wrapper.is-focus) {
  border-color: color-mix(in srgb, var(--primary-color) 45%, var(--border-color));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary-color) 10%, transparent);
}

.menu-search__input :deep(.el-input__prefix) {
  color: var(--subtle-text);
}

.menu-search {
  display: grid;
  gap: 10px;
}

.menu-search__list {
  display: grid;
  max-height: 320px;
  overflow: auto;
  gap: 4px;
}

.menu-search__item {
  display: grid;
  gap: 2px;
  width: 100%;
  border: 0;
  border-radius: 6px;
  padding: 8px;
  background: transparent;
  color: var(--text-color);
  cursor: pointer;
  text-align: left;
}

.menu-search__item:hover {
  background: var(--primary-soft-bg);
}

.menu-search__title {
  font-weight: 600;
}

.menu-search__title mark {
  border-radius: 3px;
  background: var(--el-color-warning-light-8);
  color: var(--el-color-warning-dark-2);
}

.menu-search__path {
  color: var(--muted-text);
  font-size: 12px;
}
</style>
