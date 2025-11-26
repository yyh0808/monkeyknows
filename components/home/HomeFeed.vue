<script setup lang="ts">
interface SearchEntry {
  slug: string
  title: string
  excerpt: string
  author: string
  date: string
  tags: string[]
  category: string
}

// Get current locale for API calls
const { locale } = useI18n()

// Fetch latest entries from our new search API
const { data: entries } = await useFetch<SearchEntry[]>('/api/entries/search', {
    query: { locale: locale.value },
    transform: (entries) => entries.slice(0, 12), // Get more entries for 6-column grid
    watch: [locale] // Re-fetch when locale changes
})

// Mock popular entries (in real app, fetch sorted by views)
// Reverse the order to show different entries than Latest Updates
const popularEntries = computed(() => {
    if (!entries.value) return []
    return [...entries.value].reverse().slice(0, 12).map(e => ({
        ...e,
        views: Math.floor(Math.random() * 5000) + 1000
    }))
})
</script>

<template>
  <div class="py-12 space-y-16">
    <UContainer>
      <!-- Latest Updates Section -->
      <div>
        <div class="flex items-center gap-3 mb-6">
          <UIcon name="i-heroicons-clock" class="w-6 h-6 text-primary-500" />
          <h2 class="text-2xl font-bold text-gray-900 dark:text-white font-title">{{ $t('home.recentEntries') }}</h2>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <NuxtLink
            v-for="entry in entries"
            :key="entry.slug"
            :to="`/wiki/${entry.slug}`"
            class="group"
          >
            <UCard class="h-full hover:ring-2 hover:ring-primary-500 transition-all hover:-translate-y-0.5" :ui="{ body: { base: 'h-full flex flex-col', padding: 'p-3 sm:p-4' } }">
              <div class="flex flex-col h-full gap-2">
                <h3 class="text-xs font-bold text-gray-900 dark:text-white line-clamp-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 min-h-[2rem] font-title leading-tight">
                  {{ entry.title }}
                </h3>
                <p class="text-[10px] text-gray-600 dark:text-gray-400 line-clamp-4 leading-relaxed flex-1">
                  {{ entry.excerpt }}
                </p>
                <div class="flex flex-wrap gap-1 pt-2 mt-auto border-t border-gray-100 dark:border-gray-800/50">
                  <UBadge
                    v-for="tag in entry.tags.slice(0, 2)"
                    :key="tag"
                    color="gray"
                    variant="soft"
                    size="xs"
                    class="text-[9px] px-1 py-0.5"
                  >
                    {{ tag }}
                  </UBadge>
                </div>
              </div>
            </UCard>
          </NuxtLink>
        </div>
      </div>

      <!-- Most Popular Section -->
      <div class="mt-8">
        <div class="flex items-center gap-3 mb-6">
          <UIcon name="i-heroicons-fire" class="w-6 h-6 text-primary-500" />
          <h2 class="text-2xl font-bold text-gray-900 dark:text-white font-title">{{ $t('home.popularCategories') }}</h2>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <NuxtLink
            v-for="entry in popularEntries"
            :key="entry.slug"
            :to="`/wiki/${entry.slug}`"
            class="group"
          >
            <UCard class="h-full hover:ring-2 hover:ring-primary-500 transition-all hover:-translate-y-0.5" :ui="{ body: { base: 'h-full flex flex-col', padding: 'p-3 sm:p-4' } }">
              <div class="flex flex-col h-full gap-2">
                <h3 class="text-xs font-bold text-gray-900 dark:text-white line-clamp-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 min-h-[2rem] font-title leading-tight">
                  {{ entry.title }}
                </h3>
                <p class="text-[10px] text-gray-600 dark:text-gray-400 line-clamp-4 leading-relaxed flex-1">
                  {{ entry.excerpt }}
                </p>
                <div class="flex items-center justify-between pt-2 mt-auto border-t border-gray-100 dark:border-gray-800/50">
                  <div class="flex flex-wrap gap-1">
                    <UBadge
                      v-for="tag in entry.tags.slice(0, 2)"
                      :key="tag"
                      color="gray"
                      variant="soft"
                      size="xs"
                      class="text-[9px] px-1 py-0.5"
                    >
                      {{ tag }}
                    </UBadge>
                  </div>
                  <UBadge color="primary" variant="soft" size="xs" class="flex-shrink-0 text-[9px] px-1 py-0.5">
                    <UIcon name="i-heroicons-eye" class="w-2.5 h-2.5 mr-0.5" />
                    <span>{{ entry.views }}</span>
                  </UBadge>
                </div>
              </div>
            </UCard>
          </NuxtLink>
        </div>
      </div>
    </UContainer>
  </div>
</template>
