<script setup>
import OperationButton from '@/components/common/OperationButton.vue'

defineProps({
  loading: {
    type: Boolean,
    default: false
  },
  disabled: {
    type: Boolean,
    default: false
  }
})

defineEmits(['send'])
</script>

<template>
  <div class="config-test">
    <div>
      <h4>Webhook 测试</h4>
      <p>使用当前 Webhook 告警配置发送一条测试事件。</p>
    </div>
    <OperationButton
      operation="test_webhook"
      page-key="system:config"
      :loading="loading"
      :disabled="disabled"
      icon="Promotion"
      @click="$emit('send')"
    >
      发送测试
    </OperationButton>
  </div>
</template>

<style scoped>
.config-test {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
  border-top: 1px solid var(--border-color);
  padding-top: 16px;
}

.config-test h4,
.config-test p {
  margin: 0;
}

.config-test p {
  margin-top: 4px;
  color: var(--muted-text);
}

@media (max-width: 767px) {
  .config-test {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
