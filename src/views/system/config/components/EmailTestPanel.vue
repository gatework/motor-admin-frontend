<script setup>
import { ElMessage } from 'element-plus'
import { ref } from 'vue'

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

const emit = defineEmits(['send'])
const email = ref('')
const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

function send() {
  const value = email.value.trim()
  if (!emailPattern.test(value)) {
    ElMessage.error('请输入有效的测试邮箱')
    return
  }
  emit('send', value)
}
</script>

<template>
  <div class="config-test">
    <div>
      <h4>邮件测试</h4>
      <p>使用当前 SMTP 与邮件告警配置发送一封测试邮件。</p>
    </div>
    <div class="config-test__controls">
      <el-input v-model="email" placeholder="recipient@example.com" @keyup.enter="send" />
      <OperationButton
        operation="test_email"
        page-key="system:config"
        :loading="loading"
        :disabled="disabled"
        icon="Message"
        @click="send"
      >
        发送测试
      </OperationButton>
    </div>
  </div>
</template>

<style scoped>
.config-test {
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

.config-test__controls {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}

@media (max-width: 767px) {
  .config-test__controls {
    flex-direction: column;
  }
}
</style>
