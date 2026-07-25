<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { getCaptcha } from '@/api/auth'

const props = defineProps({
  modelValue: { type: Object, default: () => ({}) },
  purpose: { type: String, required: true },
  subject: { type: String, default: '' },
  disabled: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue'])
const loading = ref(false)
const error = ref('')
let expiryTimer = null
const challenge = computed(() => props.modelValue || {})

function update(value) {
  emit('update:modelValue', { ...challenge.value, ...value })
}

async function refresh() {
  if (!props.subject || props.disabled) return
  loading.value = true
  error.value = ''
  try {
    const result = await getCaptcha({ purpose: props.purpose, subject: props.subject })
    update({
      token: result.token,
      image: result.image,
      question: result.question,
      code: '',
      expiresAt: Date.now() + Number(result.expiresIn || 0) * 1000
    })
  } catch (refreshError) {
    error.value = refreshError?.message || '验证码加载失败，请重试'
  } finally {
    loading.value = false
  }
}

watch(
  () => props.subject,
  () => update({ token: '', image: '', question: '', code: '', expiresAt: null })
)

watch(
  () => challenge.value.expiresAt,
  (expiresAt) => {
    window.clearTimeout(expiryTimer)
    if (!expiresAt) return
    const delay = Math.max(0, Number(expiresAt) - Date.now())
    expiryTimer = window.setTimeout(() => {
      update({ token: '', image: '', question: '', code: '', expiresAt: null })
      refresh()
    }, delay)
  },
  { immediate: true }
)

onBeforeUnmount(() => window.clearTimeout(expiryTimer))

defineExpose({ refresh })
</script>

<template>
  <div class="public-captcha">
    <el-input
      :model-value="challenge.code"
      placeholder="请输入图形验证码"
      :disabled="disabled || !challenge.token"
      @update:model-value="update({ code: $event })"
    />
    <button
      type="button"
      class="public-captcha__image"
      :disabled="disabled || !subject || loading"
      :aria-label="challenge.image ? '刷新图形验证码' : '获取图形验证码'"
      :title="challenge.question || '点击刷新验证码'"
      @click="refresh"
    >
      <img v-if="challenge.image" :src="challenge.image" alt="验证码图片，点击可刷新" />
      <span v-else>{{ loading ? '加载中' : '获取验证码' }}</span>
    </button>
    <small v-if="error" class="public-captcha__error" role="alert">{{ error }}</small>
  </div>
</template>

<style scoped>
.public-captcha {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 148px;
  gap: 8px;
  width: 100%;
}
.public-captcha__image {
  display: grid;
  height: 44px;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--app-bg);
  color: var(--muted-text);
  cursor: pointer;
}
.public-captcha__image:disabled {
  cursor: not-allowed;
  opacity: 0.7;
}
.public-captcha__image img {
  width: 148px;
  height: 44px;
}
.public-captcha__error {
  grid-column: 1 / -1;
  color: var(--el-color-danger);
}
</style>
