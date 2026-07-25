<script setup>
defineProps({
  groups: {
    type: Array,
    default: () => []
  },
  activeKey: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['select'])
</script>

<template>
  <aside class="config-navigation">
    <el-select
      class="config-navigation__select"
      :model-value="activeKey"
      placeholder="选择配置项"
      @change="emit('select', $event)"
    >
      <el-option-group v-for="group in groups" :key="group.key" :label="group.label">
        <el-option
          v-for="item in group.items"
          :key="item.key"
          :label="item.label"
          :value="item.key"
        />
      </el-option-group>
    </el-select>
    <el-menu
      class="config-navigation__menu"
      :default-active="activeKey"
      @select="emit('select', $event)"
    >
      <el-menu-item-group v-for="group in groups" :key="group.key" :title="group.label">
        <el-menu-item v-for="item in group.items" :key="item.key" :index="item.key">
          <el-icon><Tools /></el-icon>
          <span class="config-navigation__label">{{ item.label }}</span>
          <el-tag size="small" :type="item.configured ? 'success' : 'info'" effect="plain">
            {{ item.configured ? '已配置' : '未配置' }}
          </el-tag>
        </el-menu-item>
      </el-menu-item-group>
    </el-menu>
  </aside>
</template>

<style scoped>
.config-navigation {
  min-width: 240px;
}

.config-navigation__select {
  display: none;
  width: 100%;
  margin-bottom: 12px;
}

.config-navigation__menu {
  border: 1px solid var(--border-color);
  border-radius: 8px;
}

.config-navigation__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

@media (max-width: 900px) {
  .config-navigation {
    min-width: 0;
  }

  .config-navigation__select {
    display: block;
  }

  .config-navigation__menu {
    display: none;
  }
}
</style>
