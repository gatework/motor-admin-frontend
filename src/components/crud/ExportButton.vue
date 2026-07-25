<script setup>
import { ElMessage } from 'element-plus'
import { ref } from 'vue'

import OperationButton from '@/components/common/OperationButton.vue'

const props = defineProps({
  request: {
    type: Function,
    required: true
  },
  params: {
    type: Object,
    default: () => ({})
  },
  operation: {
    type: String,
    required: true
  },
  pageKey: {
    type: String,
    default: ''
  },
  fileName: {
    type: String,
    default: 'export.csv'
  }
})

const loading = ref(false)

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

async function exportData() {
  loading.value = true
  try {
    const response = await props.request(props.params)
    downloadBlob(response.data, props.fileName)
    ElMessage.success('导出已开始')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <OperationButton
    :operation="operation"
    :page-key="pageKey"
    :loading="loading"
    icon="Download"
    @click="exportData"
  >
    导出
  </OperationButton>
</template>
