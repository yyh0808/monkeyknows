<script setup lang="ts">
const route = useRoute()
const category = route.params.category as string

// Capitalize first letter
const categoryTitle = computed(() => category.charAt(0).toUpperCase() + category.slice(1))

// Mock fetch entries by category (replace with API)
const { data: entries, pending } = await useFetch(`/api/entries/search`, {
  query: { category: categoryTitle.value } // Assuming API supports category filter
})
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950 py-12">
    <UContainer>
      <div class="mb-8">
        <UButton to="/categories" variant="ghost" icon="i-heroicons-arrow-left" class="mb-4">Back to Categories</UButton>
        <h1 class="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3 font-title">
          <UIcon name="i-heroicons-folder" class="text-primary-500" />
          {{ categoryTitle }}
        </h1>
        <p class="text-gray-600 dark:text-gray-400 mt-2">All entries in {{ categoryTitle }}</p>
      </div>

      <div v-if="pending" class="space-y-4">
        <USkeleton class="h-24 w-full" v-for="i in 3" :key="i" />
      </div>

      <div v-else-if="entries && entries.length > 0" class="grid gap-4">
        <UCard v-for="entry in entries" :key="entry.slug" class="hover:ring-1 hover:ring-primary-500 transition-all">
          <div class="flex justify-between items-start">
            <div>
              <NuxtLink :to="`/wiki/${entry.slug}`">
                <h3 class="text-lg font-bold text-gray-900 dark:text-white hover:text-primary-500 font-title">{{ entry.title }}</h3>
              </NuxtLink>
              <p class="text-gray-600 dark:text-gray-400 text-sm mt-1 line-clamp-2">{{ entry.excerpt }}</p>
            </div>
            <div class="flex flex-col items-end gap-2">
              <span class="text-xs text-gray-500">{{ new Date(entry.updatedAt).toLocaleDateString() }}</span>
              <div class="flex gap-1">
                <UBadge v-for="tag in entry.tags.slice(0, 2)" :key="tag" color="gray" variant="soft" size="xs">{{ tag }}</UBadge>
              </div>
            </div>
          </div>
        </UCard>
      </div>

      <div v-else class="text-center py-12 bg-white dark:bg-gray-900 rounded-lg border border-dashed border-gray-300 dark:border-gray-700">
        <UIcon name="i-heroicons-document" class="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 class="text-lg font-medium text-gray-900 dark:text-white">No entries found</h3>
        <p class="text-gray-500">There are no entries in this category yet.</p>
        <UButton to="/editor" class="mt-4" color="primary">Create First Entry</UButton>
      </div>
    </UContainer>
  </div>
</template>
