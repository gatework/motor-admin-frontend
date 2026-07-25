<script setup>
import { appSettings } from '@/settings'
import { colorPresets, useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()
</script>

<template>
  <div class="ui-preferences">
    <section>
      <h3>主题与色彩</h3>
      <el-segmented
        :model-value="settings.theme"
        :options="[
          { label: '亮色', value: 'light' },
          { label: '暗色', value: 'dark' }
        ]"
        block
        @update:model-value="settings.setTheme"
      />

      <div class="ui-preferences__colors">
        <button
          v-for="color in colorPresets"
          :key="color"
          type="button"
          :class="{ active: settings.primaryColor === color }"
          :style="{ background: color }"
          :aria-label="`主色 ${color}`"
          @click="settings.setPrimaryColor(color)"
        />
      </div>
    </section>

    <section>
      <h3>布局骨架</h3>
      <el-segmented
        :model-value="settings.layoutMode"
        :options="[
          { label: '侧栏', value: 'side' },
          { label: '顶部', value: 'top' },
          { label: '混合', value: 'mix' }
        ]"
        block
        @update:model-value="settings.setLayoutMode"
      />
      <div class="ui-preferences__switches">
        <el-checkbox :model-value="settings.fixedHeader" @change="settings.toggleFixedHeader">
          固定 Header
        </el-checkbox>
        <el-checkbox :model-value="settings.showLogo" @change="settings.toggleLogo">
          显示 Logo
        </el-checkbox>
        <el-checkbox :model-value="settings.showFooter" @change="settings.toggleFooter">
          显示 Footer
        </el-checkbox>
      </div>
    </section>

    <section>
      <h3>导航与动效</h3>
      <el-segmented
        :model-value="settings.transitionName"
        :options="[
          { label: '滑入', value: 'fade-slide' },
          { label: '淡入', value: 'fade' },
          { label: '缩放', value: 'zoom-fade' },
          { label: '无', value: 'none' }
        ]"
        block
        @update:model-value="settings.setTransitionName"
      />
      <div class="ui-preferences__switches">
        <el-checkbox :model-value="settings.showTabs" @change="settings.toggleTabs">
          显示标签页
        </el-checkbox>
        <el-checkbox :model-value="settings.showBreadcrumb" @change="settings.toggleBreadcrumb">
          显示面包屑
        </el-checkbox>
        <el-checkbox :model-value="settings.showGlobalSearch" @change="settings.toggleGlobalSearch">
          菜单搜索
        </el-checkbox>
        <el-checkbox :model-value="settings.showFullscreen" @change="settings.toggleFullscreen">
          浏览器全屏
        </el-checkbox>
        <el-checkbox :model-value="settings.dynamicTitle" @change="settings.toggleDynamicTitle">
          动态标题
        </el-checkbox>
        <el-checkbox :model-value="settings.showProgress" @change="settings.toggleProgress">
          页面进度条
        </el-checkbox>
      </div>
    </section>

    <section>
      <h3>表格与辅助</h3>
      <el-segmented
        :model-value="settings.tableSize"
        :options="[
          { label: '默认', value: 'default' },
          { label: '宽松', value: 'large' },
          { label: '紧凑', value: 'small' }
        ]"
        block
        @update:model-value="settings.setTableSize"
      />
      <div class="ui-preferences__switches">
        <el-segmented
          :model-value="settings.density"
          :options="[
            { label: '宽松', value: 'comfortable' },
            { label: '默认', value: 'default' },
            { label: '紧凑', value: 'compact' }
          ]"
          block
          @update:model-value="settings.setDensity"
        />
        <el-checkbox :model-value="settings.grayMode" @change="settings.toggleGrayMode">
          灰度模式
        </el-checkbox>
        <el-checkbox :model-value="settings.colorWeakMode" @change="settings.toggleColorWeakMode">
          色弱模式
        </el-checkbox>
      </div>
    </section>

    <section v-if="settings.showFooter" class="ui-preferences__footer-preview">
      <h3>Footer</h3>
      <p>{{ appSettings.copyright }}</p>
      <span>{{ appSettings.footerText }}</span>
    </section>

    <el-button class="ui-preferences__reset" @click="settings.resetSettings">恢复默认</el-button>
  </div>
</template>

<style scoped>
.ui-preferences {
  display: grid;
  gap: 16px;
}

.ui-preferences h3 {
  margin: 0 0 10px;
  font-size: 14px;
  font-weight: 650;
}

.ui-preferences section {
  display: grid;
  gap: 10px;
}

.ui-preferences__colors {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ui-preferences__colors button {
  width: 26px;
  height: 26px;
  border: 2px solid transparent;
  border-radius: 50%;
  cursor: pointer;
}

.ui-preferences__colors button.active {
  border-color: var(--text-color);
}

.ui-preferences__switches {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 12px;
}

.ui-preferences__footer-preview {
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 10px;
  background: var(--app-bg);
}

.ui-preferences__footer-preview p,
.ui-preferences__footer-preview span {
  margin: 0;
  color: var(--muted-text);
  font-size: 12px;
}

.ui-preferences__reset {
  width: 100%;
}

@media (max-width: 420px) {
  .ui-preferences__switches {
    grid-template-columns: 1fr;
  }
}
</style>
