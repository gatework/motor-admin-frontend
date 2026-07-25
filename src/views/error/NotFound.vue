<template>
  <div class="error-page">
    <el-result icon="info" title="页面不存在" sub-title="目标页面不存在或尚未授权">
      <template #extra>
        <el-button type="primary" @click="$router.replace('/dashboard')">返回仪表盘</el-button>
      </template>
    </el-result>
  </div>
</template>

<style scoped>
.error-page {
  display: grid;
  min-height: 60vh;
  place-items: center;
}
</style>
