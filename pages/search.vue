<script setup lang="ts">
console.log('[Search Page] Component script setup started')

const route = useRoute()
const router = useRouter()
const query = ref(route.query.q as string || '')

console.log('[Search Page] Initial query from route:', route.query.q)
console.log('[Search Page] Query ref value:', query.value)

// Get current locale for API calls
const { locale } = useI18n()

// Mock search function (replace with API call later)
// In a real app, this would be an API endpoint like /api/search?q=...
const { data: results, pending } = await useFetch('/api/entries/search', {
  query: { 
    q: query,
    locale: locale.value
  },
  watch: [query, locale], // Re-fetch when query or locale changes
  // Mocking the response for now as the search API might not be fully ready for complex queries
  // Or we can rely on the API if it's implemented. Let's assume we need to mock for now based on the task context of "missing pages"
  // But wait, I saw `search.get.ts` in `server/api`. Let's try to use it.
})


console.log('[Search Page] useFetch completed, pending:', pending.value, 'results count:', results.value?.length)

function handleSearch() {
  console.log('[Search Page] handleSearch called, new query:', query.value)
  router.push({ query: { ...route.query, q: query.value } })
}

// Watch for route changes
watch(() => route.query.q, (newQuery) => {
  console.log('[Search Page] Route query changed to:', newQuery)
  query.value = newQuery as string || ''
})

// Watch results
watch(results, (newResults) => {
  console.log('[Search Page] Results updated, count:', newResults?.length)
}, { immediate: true })
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950 py-12">
    <UContainer>
      <div class="max-w-2xl mx-auto mb-12">
        <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-6 text-center font-title">{{ $t('search.title') }}</h1>
        <div class="flex gap-2">
          <UInput
            v-model="query"
            icon="i-heroicons-magnifying-glass"
            size="xl"
            :placeholder="$t('search.placeholder')"
            class="flex-1"
            @keyup.enter="handleSearch"
            autofocus
          />
          <UButton size="xl" color="primary" @click="handleSearch">{{ $t('search.button') }}</UButton>
        </div>
      </div>

      <div v-if="pending" class="space-y-4 max-w-3xl mx-auto">
        <USkeleton class="h-32 w-full" v-for="i in 3" :key="i" />
      </div>



      <div v-else-if="results && results.length > 0" class="space-y-4 max-w-3xl mx-auto">
        <p class="text-sm text-gray-500 mb-4">{{ $t('search.foundResults', { count: results.length, query: route.query.q }) }}</p>
        
        <UCard v-for="entry in results" :key="(entry as any).slug" class="hover:ring-2 hover:ring-primary-500 transition-all">
          <template #header>
            <NuxtLink :to="`/wiki/${(entry as any).slug}`" class="block">
              <h3 class="text-xl font-bold text-primary-600 dark:text-primary-400 hover:underline font-title">{{ (entry as any).title }}</h3>
            </NuxtLink>
          </template>
          <p class="text-gray-600 dark:text-gray-300 line-clamp-2 mb-3">{{ (entry as any).excerpt || 'No description available.' }}</p>
          <div class="flex gap-2">
            <UBadge color="gray" variant="soft" size="xs">{{ (entry as any).category }}</UBadge>
            <UBadge v-for="tag in (entry as any).tags" :key="tag" color="gray" variant="soft" size="xs">#{{ tag }}</UBadge>
          </div>
        </UCard>
      </div>

      <div v-else-if="route.query.q" class="text-center py-12">
        <UIcon name="i-heroicons-face-frown" class="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h2 class="text-xl font-medium text-gray-900 dark:text-white">{{ $t('search.noResults') }}</h2>
        <p class="text-gray-500">{{ $t('search.tryAdjusting') }}</p>
        <div class="mt-6 flex justify-center gap-4">
          <UButton to="/categories" variant="soft">{{ $t('search.browseCategories') }}</UButton>
          <UButton to="/tags" variant="soft">{{ $t('search.browseTags') }}</UButton>
        </div>
      </div>
    </UContainer>
  </div>
</template>
