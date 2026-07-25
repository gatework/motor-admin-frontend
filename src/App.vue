<script setup>
import { computed, onMounted } from 'vue'
import en from 'element-plus/es/locale/lang/en'
import zhCn from 'element-plus/es/locale/lang/zh-cn'

import { setI18nLocale } from '@/i18n'
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()
const elementLocale = computed(() => (settings.locale === 'en' ? en : zhCn))

onMounted(() => {
  settings.applySettings()
  setI18nLocale(settings.locale)
})
</script>

<template>
  <el-config-provider :size="settings.elementSize" :locale="elementLocale">
    <RouterView />
  </el-config-provider>
</template>
