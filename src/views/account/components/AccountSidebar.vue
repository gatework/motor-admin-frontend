<script setup>
defineProps({
  modelValue: {
    type: String,
    required: true
  },
  sections: {
    type: Array,
    default: () => []
  },
  profile: {
    type: Object,
    default: null
  },
  activeRole: {
    type: Object,
    default: null
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <header class="account-sidebar">
    <div v-if="loading" class="account-sidebar__profile account-sidebar__profile--loading">
      <el-skeleton-item variant="circle" style="width: 56px; height: 56px" />
      <el-skeleton-item variant="text" style="width: 96px" />
      <el-skeleton-item variant="text" style="width: 64px" />
    </div>
    <div v-else class="account-sidebar__profile">
      <el-avatar :size="38" :src="profile?.avatarUrl">
        {{ (profile?.name || profile?.username || 'U').slice(0, 1) }}
      </el-avatar>
      <strong>{{ profile?.name || profile?.username || '-' }}</strong>
      <span>{{ activeRole?.name || '当前角色' }}</span>
    </div>
    <el-menu
      :default-active="modelValue"
      class="account-sidebar__menu"
      mode="horizontal"
      @select="emit('update:modelValue', $event)"
    >
      <el-menu-item v-for="section in sections" :key="section.key" :index="section.key">
        <el-icon><component :is="section.icon" /></el-icon>
        <span>{{ section.label }}</span>
      </el-menu-item>
    </el-menu>
  </header>
</template>

<style scoped>
.account-sidebar {
  display: flex;
  align-items: center;
  overflow: hidden;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background: var(--card-bg);
}

.account-sidebar__profile {
  display: grid;
  flex: 0 0 auto;
  grid-template-columns: auto auto;
  align-items: center;
  column-gap: 10px;
  min-width: 190px;
  padding: 10px 14px;
  border-right: 1px solid var(--border-color);
}

.account-sidebar__profile .el-avatar {
  grid-row: 1 / 3;
}

.account-sidebar__profile span {
  color: var(--muted-text);
  font-size: 12px;
}

.account-sidebar__profile--loading {
  min-height: 58px;
}

.account-sidebar__menu {
  min-width: 0;
  flex: 1;
  overflow-x: auto;
  border-bottom: 0;
  padding: 0 8px;
}

.account-sidebar__menu :deep(.el-menu-item) {
  height: 58px;
  padding: 0 14px;
  border-bottom-width: 2px;
}

@media (max-width: 900px) {
  .account-sidebar {
    display: block;
  }
  .account-sidebar__profile {
    border-right: 0;
    border-bottom: 1px solid var(--border-color);
  }
}
</style>
