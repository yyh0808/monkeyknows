<script setup lang="ts">
const route = useRoute()
const slug = route.params.slug as string

const { data: versions, pending } = await useFetch(`/api/entries/${slug}/history`)

const columns = [{
  key: 'version',
  label: 'Version'
}, {
  key: 'createdAt',
  label: 'Date',
  sortable: true
}, {
  key: 'editor.username',
  label: 'Editor'
}, {
  key: 'changeLog',
  label: 'Change Log'
}]

function formatDate(date: string) {
  return new Date(date).toLocaleString()
}
</script>

<template>
  <div class="max-w-4xl mx-auto">
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-3xl font-bold font-title">History: {{ slug }}</h1>
      <UButton :to="`/wiki/${slug}`" icon="i-heroicons-arrow-left" variant="ghost">Back to Entry</UButton>
    </div>

    <UTable :rows="versions || []" :columns="columns" :loading="pending">
      <template #createdAt-data="{ row }">
        {{ formatDate(row.createdAt) }}
      </template>
    </UTable>
  </div>
</template>
