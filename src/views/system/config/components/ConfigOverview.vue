<script setup>
import { computed } from 'vue'

const props = defineProps({
  securityOverview: {
    type: Object,
    default: null
  },
  notificationOverview: {
    type: Object,
    default: null
  },
  loading: {
    type: Boolean,
    default: false
  },
  error: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['retry'])

const channelConfigured = computed(
  () =>
    props.notificationOverview?.smtp?.configured ||
    props.notificationOverview?.webhookAlerts?.configured
)

const failedDeliveries = computed(
  () =>
    props.notificationOverview?.recentDeliveries?.filter((item) => item.status === 'failed')
      .length ?? 0
)
</script>

<template>
  <div v-if="loading" class="overview-grid" aria-busy="true">
    <section v-for="index in 2" :key="index" class="overview-panel overview-panel--loading">
      <el-skeleton animated :rows="4" />
    </section>
  </div>

  <section v-else-if="error" class="overview-error">
    <el-alert :title="error" type="error" :closable="false" show-icon>
      <template #default>
        <el-button link type="primary" @click="emit('retry')">重试</el-button>
      </template>
    </el-alert>
  </section>

  <div v-else class="overview-grid">
    <section class="overview-panel">
      <div class="overview-panel__header">
        <div>
          <h3>登录安全</h3>
          <p>验证码、失败保护和账号状态</p>
        </div>
        <el-tag
          :type="securityOverview?.login?.autoLockEnabled ? 'success' : 'info'"
          effect="plain"
        >
          {{ securityOverview?.login?.autoLockEnabled ? '自动锁定已启用' : '自动锁定未启用' }}
        </el-tag>
      </div>
      <div class="metric-grid">
        <div>
          <span>启用用户</span>
          <strong>{{ securityOverview?.users?.enabled ?? '-' }}</strong>
        </div>
        <div>
          <span>锁定用户</span>
          <strong>{{ securityOverview?.users?.locked ?? '-' }}</strong>
        </div>
        <div>
          <span>邮箱已验证</span>
          <strong>{{ securityOverview?.users?.emailVerified ?? '-' }}</strong>
        </div>
      </div>
    </section>
    <section class="overview-panel">
      <div class="overview-panel__header">
        <div>
          <h3>通知通道</h3>
          <p>SMTP、异常告警、Webhook 和投递状态</p>
        </div>
        <el-tag :type="channelConfigured ? 'success' : 'warning'" effect="plain">
          {{ channelConfigured ? '通道已配置' : '通道未配置' }}
        </el-tag>
      </div>
      <div class="metric-grid">
        <div>
          <span>邮件告警</span>
          <strong>{{ notificationOverview?.emailAlerts?.enabled ? '启用' : '停用' }}</strong>
        </div>
        <div>
          <span>Webhook</span>
          <strong>{{ notificationOverview?.webhookAlerts?.enabled ? '启用' : '停用' }}</strong>
          <small v-if="notificationOverview?.webhookAlerts?.endpointPreview">
            {{ notificationOverview.webhookAlerts.endpointPreview }}
          </small>
        </div>
        <div>
          <span>投递失败</span>
          <strong>{{ failedDeliveries }}</strong>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.overview-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 12px;
}

.overview-panel {
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 16px;
  background: var(--card-bg);
  box-shadow: var(--surface-shadow);
}

.overview-panel--loading {
  min-height: 166px;
}

.overview-error {
  margin-bottom: 12px;
}

.overview-panel__header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.overview-panel h3,
.overview-panel p {
  margin: 0;
}

.overview-panel p {
  margin-top: 4px;
  color: var(--muted-text);
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 14px;
}

.metric-grid div {
  display: grid;
  gap: 4px;
  border-radius: var(--radius-sm);
  padding: 10px;
  background: var(--surface-muted);
}

.metric-grid span,
.metric-grid small {
  color: var(--muted-text);
}

.metric-grid strong {
  color: var(--text-color);
  font-size: 20px;
  font-weight: 700;
}

@media (max-width: 900px) {
  .overview-grid {
    grid-template-columns: 1fr;
  }
}
</style>
