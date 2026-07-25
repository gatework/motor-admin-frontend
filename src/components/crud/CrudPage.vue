<script setup>
import PageContainer from '@/components/common/PageContainer.vue'
import ProTable from '@/components/crud/ProTable.vue'
</script>

<template>
  <PageContainer :title="$attrs.title" :description="$attrs.description" :card="false">
    <slot name="before" />
    <ProTable v-bind="$attrs">
      <template v-for="(_, name) in $slots" :key="name" #[name]="slotProps">
        <slot v-if="!['before', 'after'].includes(name)" :name="name" v-bind="slotProps" />
      </template>
    </ProTable>
    <slot name="after" />
  </PageContainer>
</template>
