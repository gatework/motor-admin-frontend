<script setup>
import { ref } from 'vue'

defineProps({
  model: {
    type: Object,
    required: true
  },
  rules: {
    type: Object,
    default: () => ({})
  },
  labelWidth: {
    type: String,
    default: '108px'
  },
  columns: {
    type: Number,
    default: 1
  }
})

const formRef = ref()

defineExpose({
  validate: (...args) => formRef.value?.validate(...args),
  resetFields: (...args) => formRef.value?.resetFields(...args),
  clearValidate: (...args) => formRef.value?.clearValidate(...args),
  scrollToField: (...args) => formRef.value?.scrollToField(...args)
})
</script>

<template>
  <el-form
    ref="formRef"
    class="crud-form"
    :style="{ '--crud-form-columns': columns }"
    :model="model"
    :rules="rules"
    :label-width="labelWidth"
  >
    <slot />
  </el-form>
</template>

<style scoped>
.crud-form {
  display: grid;
  grid-template-columns: repeat(var(--crud-form-columns), minmax(0, 1fr));
  gap: 0 var(--space-4);

  padding: var(--space-2) 0;
}

.crud-form :deep(.el-form-item) {
  min-width: 0;
  margin-bottom: var(--space-4);
}

@media (max-width: 767px) {
  .crud-form {
    grid-template-columns: 1fr;
  }

  .crud-form :deep(.el-form-item__label) {
    justify-content: flex-start;
  }
}
</style>
