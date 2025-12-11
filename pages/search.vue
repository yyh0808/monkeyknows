<script setup lang="ts">
interface SearchResult {
  slug: string
  title: string
  excerpt: string
  author: string | null
  date: string
  updatedAt: string
  tags: string[]
  category: string
  type: 'wiki' | 'tutorial'
  url: string
  topicSlug?: string
  topicTitle?: string
}

const route = useRoute()
const router = useRouter()
const query = ref(route.query.q as string || '')
const searchType = ref((route.query.type as string) || 'all')

// Get current locale for API calls
const { locale } = useI18n()

// Search with type filter
const { data: results, pending } = await useFetch<SearchResult[]>('/api/entries/search', {
  query: { 
    q: query,
    locale: locale.value,
    type: searchType
  },
  watch: [query, locale, searchType]
})

function handleSearch() {
  router.push({ 
    query: { 
      ...route.query, 
      q: query.value,
      type: searchType.value !== 'all' ? searchType.value : undefined
    } 
  })
}

function setSearchType(type: string) {
  searchType.value = type
  router.push({ 
    query: { 
      ...route.query, 
      type: type !== 'all' ? type : undefined
    } 
  })
}

// Watch for route changes
watch(() => route.query.q, (newQuery) => {
  query.value = newQuery as string || ''
})

watch(() => route.query.type, (newType) => {
  searchType.value = (newType as string) || 'all'
})

// Get type badge color
const getTypeBadgeColor = (type: string) => {
  return type === 'wiki' ? 'blue' : 'green'
}

// Get type label
const getTypeLabel = (type: string) => {
  return type === 'wiki' ? 'Wiki' : 'Tutorial'
}
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950 py-12">
    <UContainer>
      <div class="max-w-2xl mx-auto mb-8">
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

      <!-- Type Filter Buttons -->
      <div class="max-w-3xl mx-auto mb-6">
        <div class="flex gap-2 justify-center">
          <UButton
            :color="searchType === 'all' ? 'primary' : 'gray'"
            :variant="searchType === 'all' ? 'solid' : 'soft'"
            size="sm"
            @click="setSearchType('all')"
          >
            {{ $t('search.filterAll') }}
          </UButton>
          <UButton
            :color="searchType === 'wiki' ? 'primary' : 'gray'"
            :variant="searchType === 'wiki' ? 'solid' : 'soft'"
            size="sm"
            icon="i-heroicons-book-open"
            @click="setSearchType('wiki')"
          >
            Wiki
          </UButton>
          <UButton
            :color="searchType === 'tutorial' ? 'primary' : 'gray'"
            :variant="searchType === 'tutorial' ? 'solid' : 'soft'"
            size="sm"
            icon="i-heroicons-academic-cap"
            @click="setSearchType('tutorial')"
          >
            {{ $t('search.filterTutorials') }}
          </UButton>
        </div>
      </div>

      <div v-if="pending" class="space-y-4 max-w-3xl mx-auto">
        <USkeleton class="h-32 w-full" v-for="i in 3" :key="i" />
      </div>

      <div v-else-if="results && results.length > 0" class="space-y-4 max-w-3xl mx-auto">
        <p class="text-sm text-gray-500 mb-4">{{ $t('search.foundResults', { count: results.length, query: route.query.q }) }}</p>
        
        <UCard v-for="entry in results" :key="`${entry.type}-${entry.slug}`" class="hover:ring-2 hover:ring-primary-500 transition-all">
          <template #header>
            <div class="flex items-start justify-between gap-2">
              <NuxtLink :to="entry.url" class="block flex-1">
                <h3 class="text-xl font-bold text-primary-600 dark:text-primary-400 hover:underline font-title">{{ entry.title }}</h3>
              </NuxtLink>
              <!-- Type Badge -->
              <UBadge 
                :color="getTypeBadgeColor(entry.type)" 
                variant="soft" 
                size="xs"
                class="flex-shrink-0"
              >
                <UIcon 
                  :name="entry.type === 'wiki' ? 'i-heroicons-book-open' : 'i-heroicons-academic-cap'" 
                  class="w-3 h-3 mr-1" 
                />
                {{ getTypeLabel(entry.type) }}
              </UBadge>
            </div>
          </template>
          
          <!-- Tutorial topic info -->
          <p v-if="entry.type === 'tutorial' && entry.topicTitle" class="text-xs text-gray-500 dark:text-gray-400 mb-2">
            <UIcon name="i-heroicons-folder" class="w-3 h-3 inline mr-1" />
            {{ entry.topicTitle }}
          </p>
          
          <p class="text-gray-600 dark:text-gray-300 line-clamp-2 mb-3">{{ entry.excerpt || 'No description available.' }}</p>
          <div class="flex flex-wrap gap-2">
            <UBadge color="gray" variant="soft" size="xs">{{ entry.category }}</UBadge>
            <UBadge v-for="tag in entry.tags?.slice(0, 3)" :key="tag" color="gray" variant="soft" size="xs">#{{ tag }}</UBadge>
          </div>
        </UCard>
      </div>

      <div v-else-if="route.query.q" class="text-center py-12">
        <UIcon name="i-heroicons-face-frown" class="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h2 class="text-xl font-medium text-gray-900 dark:text-white">{{ $t('search.noResults') }}</h2>
        <p class="text-gray-500">{{ $t('search.tryAdjusting') }}</p>
        <div class="mt-6 flex justify-center gap-4">
          <UButton to="/categories" variant="soft">{{ $t('search.browseCategories') }}</UButton>
          <UButton to="/tutorials" variant="soft">{{ $t('search.browseTutorials') }}</UButton>
        </div>
      </div>
    </UContainer>
  </div>
</template>
