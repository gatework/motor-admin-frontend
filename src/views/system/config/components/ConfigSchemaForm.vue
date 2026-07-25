<script setup>
import { ElMessageBox } from 'element-plus'
import { computed, reactive, ref, watch } from 'vue'

import {
  buildInitialForm,
  buildPayload,
  buildRules,
  isListField,
  normalizeOptions,
  stringifySorted
} from '@/views/system/config/configForm'

const props = defineProps({
  config: {
    type: Object,
    default: null
  },
  readonly: {
    type: Boolean,
    default: false
  }
})
const emit = defineEmits(['dirty-change'])

const formRef = ref()
const form = reactive({})
const clearSensitiveMap = reactive({})
const snapshot = ref('')
const rules = computed(() => buildRules(props.config))
const dirty = computed(() => {
  if (!props.config) return false
  return stringifySorted(buildPayload(props.config, form, clearSensitiveMap)) !== snapshot.value
})

watch(
  () => props.config,
  (config) => reset(config),
  { immediate: true }
)

watch(dirty, (value) => emit('dirty-change', value), { immediate: true })

function reset(config) {
  Object.keys(form).forEach((key) => delete form[key])
  Object.keys(clearSensitiveMap).forEach((key) => delete clearSensitiveMap[key])
  Object.assign(form, buildInitialForm(config))
  snapshot.value = stringifySorted(buildPayload(config, form, clearSensitiveMap))
}

async function clearSensitiveField(key) {
  try {
    await ElMessageBox.confirm('确定清空该敏感字段？保存后旧值将被删除。', '确认清空', {
      type: 'warning',
      confirmButtonText: '清空',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }
  form[key] = null
  clearSensitiveMap[key] = true
}

async function validateAndBuildPayload() {
  await formRef.value.validate()
  return buildPayload(props.config, form, clearSensitiveMap)
}

defineExpose({
  form,
  isDirty: dirty,
  hasUnsavedChanges: () => dirty.value,
  validateAndBuildPayload
})
</script>

<template>
  <el-form
    v-if="config"
    ref="formRef"
    class="config-form"
    :model="form"
    :rules="rules"
    label-width="148px"
  >
    <el-form-item
      v-for="field in config.fields"
      :key="field.key"
      :label="field.label"
      :prop="field.key"
      :required="field.required"
    >
      <div class="field-control">
        <el-switch v-if="field.type === 'boolean'" v-model="form[field.key]" :disabled="readonly" />
        <el-input-number
          v-else-if="field.type === 'integer'"
          v-model="form[field.key]"
          :min="field.min"
          :max="field.max"
          controls-position="right"
          class="number-input"
          :disabled="readonly"
        />
        <el-select
          v-else-if="field.type === 'select'"
          v-model="form[field.key]"
          :clearable="field.clearable"
          class="wide-control"
          :disabled="readonly"
        >
          <el-option
            v-for="option in normalizeOptions(field.options)"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
        <el-select
          v-else-if="isListField(field)"
          v-model="form[field.key]"
          multiple
          filterable
          allow-create
          default-first-option
          clearable
          class="wide-control"
          :disabled="readonly"
        />
        <el-input
          v-else-if="field.type === 'textarea'"
          v-model="form[field.key]"
          type="textarea"
          :rows="4"
          clearable
          class="wide-control"
          :disabled="readonly"
        />
        <el-input
          v-else-if="field.sensitive"
          v-model="form[field.key]"
          :type="field.type === 'password' ? 'password' : 'text'"
          show-password
          clearable
          class="wide-control"
          placeholder="留空表示保留原值"
          :disabled="readonly"
        />
        <el-input
          v-else
          v-model="form[field.key]"
          clearable
          class="wide-control"
          :disabled="readonly"
        />
        <el-tooltip
          v-if="!readonly && field.sensitive && field.clearable"
          content="清空该敏感字段"
          placement="top"
        >
          <el-button type="danger" text @click="clearSensitiveField(field.key)">
            <el-icon><Delete /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tag v-if="clearSensitiveMap[field.key]" type="danger" effect="plain">保存后清空</el-tag>
      </div>
    </el-form-item>
  </el-form>
</template>

<style scoped>
.field-control {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 8px;
}

.wide-control {
  width: 100%;
}

.number-input {
  width: 180px;
}

@media (max-width: 767px) {
  .field-control {
    align-items: stretch;
    flex-direction: column;
  }

  .number-input {
    width: 100%;
  }
}
</style>
