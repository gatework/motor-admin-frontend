<template>
  <div class="error-page">
    <el-result icon="warning" title="没有权限" sub-title="当前账号无权访问该页面">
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
