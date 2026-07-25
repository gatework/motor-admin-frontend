<script setup>
import * as echarts from 'echarts'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  option: {
    type: Object,
    default: () => ({})
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const chartRef = ref()
let chart = null
let observer = null

function render() {
  if (!chart || !props.option) return
  chart.setOption(props.option, true)
}

onMounted(() => {
  chart = echarts.init(chartRef.value)
  render()
  observer = new ResizeObserver(() => chart?.resize())
  observer.observe(chartRef.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  chart?.dispose()
  chart = null
})

watch(() => props.option, render, { deep: true })
watch(
  () => props.loading,
  (value) => {
    if (!chart) return
    if (value) chart.showLoading()
    else chart.hideLoading()
  },
  { immediate: true }
)
</script>

<template>
  <div ref="chartRef" class="base-chart" />
</template>

<style scoped>
.base-chart {
  width: 100%;
  min-height: 260px;
}
</style>
