<script setup>
import { computed, ref, watch } from 'vue'

import CopyText from '@/components/common/CopyText.vue'
import JsonViewer from '@/components/common/JsonViewer.vue'
import { formatDateTime } from '@/utils/format'

const props = defineProps({
  detail: {
    type: Object,
    required: true
  }
})

const activeTab = ref('overview')

const hasError = computed(() =>
  Boolean(
    props.detail.errorClass || props.detail.errorMessage || props.detail.errorBacktrace?.length
  )
)

watch(
  () => props.detail.id,
  () => {
    activeTab.value = 'overview'
  }
)

function statusType(status) {
  const value = Number(status || 0)
  if (value >= 500) return 'danger'
  if (value >= 400) return 'warning'
  if (value >= 300) return 'info'
  return 'success'
}

function formatBytes(value) {
  const bytes = Number(value || 0)
  if (!bytes) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function hasContent(value) {
  if (Array.isArray(value)) return value.length > 0
  if (value && typeof value === 'object') return Object.keys(value).length > 0
  return value !== null && value !== undefined && value !== ''
}

function display(value) {
  return value === null || value === undefined || value === '' ? '-' : value
}
</script>

<template>
  <div class="request-log-detail">
    <section class="request-log-hero">
      <div class="request-log-hero__main">
        <div class="request-log-hero__request">
          <el-tag class="request-method" effect="dark">{{ detail.requestMethod || '-' }}</el-tag>
          <strong :title="detail.requestPath">{{ detail.requestPath || '-' }}</strong>
        </div>
        <div class="request-log-hero__trace">
          <span>Trace ID</span>
          <CopyText :value="detail.traceId" />
        </div>
      </div>
      <div class="request-log-hero__metrics">
        <div>
          <span>响应状态</span>
          <el-tag :type="statusType(detail.responseStatus)" effect="light">
            {{ detail.responseStatus || '-' }}
          </el-tag>
        </div>
        <div>
          <span>耗时</span>
          <strong>{{ detail.durationMs ?? 0 }} ms</strong>
        </div>
        <div>
          <span>结果</span>
          <strong :class="detail.success ? 'is-success' : 'is-danger'">
            {{ detail.success ? '成功' : '失败' }}
          </strong>
        </div>
      </div>
    </section>

    <el-tabs v-model="activeTab" class="request-log-tabs">
      <el-tab-pane label="概览" name="overview">
        <section class="detail-section">
          <h3>调用信息</h3>
          <dl class="detail-grid">
            <div>
              <dt>审计分类</dt>
              <dd>{{ display(detail.auditCategory) }}</dd>
            </div>
            <div>
              <dt>接口标识</dt>
              <dd><CopyText :value="detail.endpointKey" /></dd>
            </div>
            <div>
              <dt>控制器 / 动作</dt>
              <dd>{{ display(detail.controller) }}#{{ display(detail.action) }}</dd>
            </div>
            <div>
              <dt>授权范围</dt>
              <dd>{{ display(detail.authorizationScope) }}</dd>
            </div>
            <div>
              <dt>授权结果</dt>
              <dd>{{ display(detail.authorizationResult) }}</dd>
            </div>
            <div>
              <dt>拒绝原因</dt>
              <dd>{{ display(detail.denialReason) }}</dd>
            </div>
            <div>
              <dt>开始时间</dt>
              <dd>{{ formatDateTime(detail.startedAt) }}</dd>
            </div>
            <div>
              <dt>结束时间</dt>
              <dd>{{ formatDateTime(detail.finishedAt) }}</dd>
            </div>
          </dl>
        </section>

        <section class="detail-section">
          <h3>访问身份</h3>
          <dl class="detail-grid">
            <div>
              <dt>有效用户</dt>
              <dd>{{ display(detail.username) }} · #{{ display(detail.effectiveUserId) }}</dd>
            </div>
            <div>
              <dt>发起用户 ID</dt>
              <dd>{{ display(detail.actorUserId) }}</dd>
            </div>
            <div>
              <dt>会话 ID</dt>
              <dd>{{ display(detail.sessionId) }}</dd>
            </div>
            <div>
              <dt>API 密钥 ID</dt>
              <dd>{{ display(detail.apiKeyId) }}</dd>
            </div>
            <div>
              <dt>凭证类型</dt>
              <dd>{{ display(detail.credentialType) }}</dd>
            </div>
            <div>
              <dt>活动角色</dt>
              <dd>{{ display(detail.activeRoleName) }} · {{ display(detail.activeRoleCode) }}</dd>
            </div>
            <div>
              <dt>客户端 IP</dt>
              <dd><CopyText :value="detail.ip" /></dd>
            </div>
            <div>
              <dt>语言</dt>
              <dd>{{ display(detail.locale) }}</dd>
            </div>
          </dl>
          <div class="detail-long-field">
            <span>User-Agent</span>
            <p>{{ display(detail.userAgent) }}</p>
          </div>
        </section>
      </el-tab-pane>

      <el-tab-pane label="请求" name="request">
        <section class="detail-section">
          <h3>请求端点</h3>
          <div class="detail-endpoint">
            <el-tag class="request-method" effect="plain">{{ detail.requestMethod || '-' }}</el-tag>
            <CopyText :value="detail.requestUrl" />
          </div>
          <dl class="detail-grid detail-grid--compact">
            <div>
              <dt>Content-Type</dt>
              <dd>{{ display(detail.requestContentType) }}</dd>
            </div>
            <div>
              <dt>请求大小</dt>
              <dd>{{ formatBytes(detail.requestBytes) }}</dd>
            </div>
            <div>
              <dt>事件主体</dt>
              <dd>{{ display(detail.eventSubject) }}</dd>
            </div>
            <div>
              <dt>身份代入</dt>
              <dd>{{ detail.impersonation ? '是' : '否' }}</dd>
            </div>
          </dl>
        </section>
        <JsonViewer
          v-if="hasContent(detail.requestParams)"
          title="请求参数"
          :value="detail.requestParams"
        />
        <el-empty v-else description="该请求没有参数" :image-size="72" />
        <JsonViewer
          v-if="hasContent(detail.auditMetadata)"
          class="detail-json-block"
          title="审计元数据"
          :value="detail.auditMetadata"
        />
      </el-tab-pane>

      <el-tab-pane label="响应" name="response">
        <section class="detail-section">
          <h3>响应信息</h3>
          <dl class="detail-grid detail-grid--compact">
            <div>
              <dt>状态码</dt>
              <dd>
                <el-tag :type="statusType(detail.responseStatus)">
                  {{ detail.responseStatus || '-' }}
                </el-tag>
              </dd>
            </div>
            <div>
              <dt>Content-Type</dt>
              <dd>{{ display(detail.responseContentType) }}</dd>
            </div>
            <div>
              <dt>响应大小</dt>
              <dd>{{ formatBytes(detail.responseBytes) }}</dd>
            </div>
            <div>
              <dt>截断字段</dt>
              <dd>
                {{ detail.truncatedFields?.length ? detail.truncatedFields.join('、') : '无' }}
              </dd>
            </div>
          </dl>
        </section>
        <JsonViewer
          v-if="hasContent(detail.responseBody)"
          title="响应内容"
          :value="detail.responseBody"
        />
        <el-empty v-else description="没有记录响应内容" :image-size="72" />
      </el-tab-pane>

      <el-tab-pane v-if="hasError" label="错误" name="error">
        <el-alert
          type="error"
          :closable="false"
          show-icon
          :title="detail.errorClass || '请求执行失败'"
          :description="detail.errorMessage || '未记录错误信息'"
        />
        <JsonViewer
          v-if="detail.errorBacktrace?.length"
          class="detail-json-block"
          title="错误堆栈"
          :value="detail.errorBacktrace"
        />
      </el-tab-pane>

      <el-tab-pane label="原始数据" name="raw">
        <JsonViewer title="完整日志记录" :value="detail" />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<style scoped>
.request-log-detail {
  display: grid;
  min-width: 0;
  gap: 16px;
}

.request-log-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 18px;
  padding: 16px;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background: linear-gradient(135deg, var(--primary-soft-bg), var(--card-bg) 62%);
}

.request-log-hero__main,
.request-log-hero__request,
.request-log-hero__trace {
  min-width: 0;
}

.request-log-hero__main {
  display: grid;
  gap: 9px;
}

.request-log-hero__request,
.detail-endpoint {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
}

.request-log-hero__request strong {
  overflow: hidden;
  font-size: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.request-method {
  flex: 0 0 auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-weight: 700;
}

.request-log-hero__trace {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--muted-text);
  font-size: 12px;
}

.request-log-hero__metrics {
  display: grid;
  grid-template-columns: repeat(3, auto);
  gap: 22px;
}

.request-log-hero__metrics > div {
  display: grid;
  gap: 5px;
}

.request-log-hero__metrics span,
.detail-long-field > span {
  color: var(--muted-text);
  font-size: 12px;
}

.is-success {
  color: var(--el-color-success);
}

.is-danger {
  color: var(--el-color-danger);
}

.request-log-tabs {
  min-width: 0;
}

.detail-section {
  margin-bottom: 14px;
  padding: 14px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--card-bg);
  box-shadow: var(--surface-shadow);
}

.detail-section h3 {
  margin: 0 0 12px;
  font-size: 14px;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
}

.detail-grid--compact {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.detail-grid > div {
  min-width: 0;
  padding: 10px;
  border-radius: var(--radius-sm);
  background: var(--surface-muted);
}

.detail-grid dt {
  margin-bottom: 5px;
  color: var(--muted-text);
  font-size: 11px;
}

.detail-grid dd {
  min-width: 0;
  margin: 0;
  overflow-wrap: anywhere;
}

.detail-long-field {
  margin-top: 12px;
  padding: 10px;
  border-radius: var(--radius-sm);
  background: var(--surface-muted);
}

.detail-long-field p {
  margin: 6px 0 0;
  overflow-wrap: anywhere;
  line-height: 1.55;
}

.detail-endpoint {
  padding: 10px;
  border-radius: var(--radius-sm);
  background: var(--surface-muted);
}

.detail-endpoint :deep(.copyable-text) {
  min-width: 0;
}

.detail-json-block {
  margin-top: 14px;
}

@media (max-width: 760px) {
  .request-log-hero {
    grid-template-columns: 1fr;
  }

  .request-log-hero__metrics,
  .detail-grid,
  .detail-grid--compact {
    grid-template-columns: 1fr;
  }
}
</style>
