<script setup>
defineProps({
  hint: { type: String, default: '' },
  passwordLabel: { type: String, default: '密码' },
  confirmationLabel: { type: String, default: '确认密码' }
})

const password = defineModel('password', { type: String, default: '' })
const confirmation = defineModel('confirmation', { type: String, default: '' })
</script>

<template>
  <el-form-item :label="passwordLabel" prop="password">
    <el-input
      v-model="password"
      type="password"
      show-password
      autocomplete="new-password"
    />
    <small v-if="hint" class="public-password-fields__hint">{{ hint }}</small>
  </el-form-item>
  <el-form-item :label="confirmationLabel" prop="passwordConfirmation">
    <el-input
      v-model="confirmation"
      type="password"
      show-password
      autocomplete="new-password"
    />
  </el-form-item>
</template>

<style scoped>
.public-password-fields__hint {
  color: var(--muted-text);
}
</style>
