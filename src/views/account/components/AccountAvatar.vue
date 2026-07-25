<script setup>
import Cropper from 'cropperjs'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps({
  avatarUrl: {
    type: String,
    default: ''
  },
  displayName: {
    type: String,
    default: ''
  },
  loading: {
    type: Boolean,
    default: false
  },
  readonly: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['save'])
const urlInput = ref(props.avatarUrl || '')
const cropperVisible = ref(false)
const cropperSource = ref('')
const fileInputRef = ref()
const imageRef = ref()
let cropper = null
let objectUrl = ''

const hasUrlChange = computed(() => urlInput.value.trim() !== (props.avatarUrl || '').trim())

watch(
  () => props.avatarUrl,
  (value) => {
    urlInput.value = value || ''
  }
)

function destroyCropper() {
  cropper?.destroy()
  cropper = null
  if (objectUrl) URL.revokeObjectURL(objectUrl)
  objectUrl = ''
}

async function openCropper(file) {
  if (props.readonly || props.loading) return
  destroyCropper()
  objectUrl = URL.createObjectURL(file)
  cropperSource.value = objectUrl
  cropperVisible.value = true
  await nextTick()
  cropper = new Cropper(imageRef.value, {
    aspectRatio: 1,
    viewMode: 1,
    autoCropArea: 0.9
  })
}

function selectFile(event) {
  if (props.readonly || props.loading) return
  const file = event.target.files?.[0]
  event.target.value = ''
  if (file) openCropper(file)
}

async function saveCroppedAvatar() {
  if (props.readonly || props.loading) return
  const canvas = await cropper?.getCropperCanvas()?.$toCanvas({ width: 256, height: 256 })
  if (!canvas) return
  emit('save', { avatarDataUrl: canvas.toDataURL('image/png') })
  cropperVisible.value = false
  destroyCropper()
}

function saveUrlAvatar() {
  if (props.readonly || props.loading || !hasUrlChange.value) return
  emit('save', { avatarUrl: urlInput.value.trim() })
}

function openFilePicker() {
  if (props.readonly || props.loading) return
  fileInputRef.value?.click()
}

onBeforeUnmount(destroyCropper)
</script>

<template>
  <div class="account-avatar">
    <el-avatar :size="72" :src="urlInput">
      {{ displayName.slice(0, 1) || 'U' }}
    </el-avatar>
    <div class="account-avatar__actions">
      <div class="account-avatar__url">
        <el-input
          v-model="urlInput"
          placeholder="头像 URL"
          clearable
          :disabled="readonly || loading"
        />
        <el-button :loading="loading" :disabled="readonly || !hasUrlChange" @click="saveUrlAvatar">
          保存 URL
        </el-button>
      </div>
      <input
        ref="fileInputRef"
        class="account-avatar__file"
        type="file"
        accept="image/*"
        @change="selectFile"
      />
      <el-button :disabled="readonly || loading" @click="openFilePicker">选择并裁剪头像</el-button>
    </div>

    <el-dialog
      v-model="cropperVisible"
      title="裁剪头像"
      width="560px"
      destroy-on-close
      :close-on-click-modal="!loading"
      :close-on-press-escape="!loading"
      @closed="destroyCropper"
    >
      <div class="account-avatar__cropper">
        <img ref="imageRef" :src="cropperSource" alt="待裁剪头像" />
      </div>
      <template #footer>
        <el-button :disabled="loading" @click="cropperVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="loading"
          :disabled="readonly"
          @click="saveCroppedAvatar"
        >
          保存头像
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.account-avatar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.account-avatar__actions {
  display: grid;
  min-width: 0;
  flex: 1;
  gap: 8px;
}

.account-avatar__url {
  display: flex;
  gap: 8px;
}

.account-avatar__file {
  display: none;
}

.account-avatar__cropper {
  max-height: 420px;
  overflow: hidden;
}

.account-avatar__cropper img {
  display: block;
  max-width: 100%;
}

@media (max-width: 767px) {
  .account-avatar,
  .account-avatar__url {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
