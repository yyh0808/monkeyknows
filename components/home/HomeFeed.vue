<script setup lang="ts">
const items = [{
  slot: 'latest',
  label: 'Latest Updates',
  icon: 'i-heroicons-clock'
}, {
  slot: 'hottest',
  label: 'Most Popular',
  icon: 'i-heroicons-fire'
}, {
  slot: 'categories',
  label: 'All Categories',
  icon: 'i-heroicons-squares-2x2'
}]

const activeTab = ref(0)

interface SearchEntry {
  slug: string
  title: string
  excerpt: string
  author: string
  date: string
  tags: string[]
  category: string
}

// Fetch latest entries from our new search API
const { data: entries } = await useFetch<SearchEntry[]>('/api/entries/search', {
    transform: (entries) => entries.slice(0, 12) // Get more entries for 6-column grid
})

// Mock popular entries (in real app, fetch sorted by views)
const popularEntries = computed(() => {
    if (!entries.value) return []
    return [...entries.value].sort(() => 0.5 - Math.random()).slice(0, 12).map(e => ({
        ...e,
        views: Math.floor(Math.random() * 5000) + 1000
    }))
})

const categories = [
    { name: 'Frontend', count: 15, icon: 'i-heroicons-computer-desktop' },
    { name: 'Backend', count: 12, icon: 'i-heroicons-server' },
    { name: 'DevOps', count: 8, icon: 'i-heroicons-cloud' },
    { name: 'Mobile', count: 5, icon: 'i-heroicons-device-phone-mobile' },
    { name: 'Database', count: 10, icon: 'i-heroicons-circle-stack' },
    { name: 'Security', count: 4, icon: 'i-heroicons-shield-check' },
]
</script>

<template>
  <div class="py-12">
    <UContainer>
      <UTabs :items="items" class="w-full" />

      <!-- Latest Updates -->
      <div v-if="activeTab === 0">
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6">
          <NuxtLink 
            v-for="entry in entries" 
            :key="entry.slug" 
            :to="`/wiki/${entry.slug}`"
            class="group"
          >
            <UCard class="h-full hover:ring-2 hover:ring-primary-500 transition-all hover:-translate-y-0.5">
              <div class="space-y-2">
                <h3 class="text-sm font-bold text-gray-900 dark:text-white line-clamp-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 min-h-[2.5rem] font-title">
                  {{ entry.title }}
                </h3>
                <p class="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
                  {{ entry.excerpt }}
                </p>
                <div class="flex flex-wrap gap-1">
                  <UBadge 
                    v-for="tag in entry.tags.slice(0, 2)" 
                    :key="tag" 
                    color="gray" 
                    variant="soft" 
                    size="xs"
                    class="text-[10px]"
                  >
                    {{ tag }}
                  </UBadge>
                </div>
              </div>
            </UCard>
          </NuxtLink>
        </div>
      </div>

      <!-- Most Popular -->
      <div v-if="activeTab === 1">
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6">
          <NuxtLink 
            v-for="entry in popularEntries" 
            :key="entry.slug" 
            :to="`/wiki/${entry.slug}`"
            class="group"
          >
            <UCard class="h-full hover:ring-2 hover:ring-primary-500 transition-all hover:-translate-y-0.5">
              <div class="space-y-2">
                <div class="flex items-start justify-between gap-2">
                  <h3 class="text-sm font-bold text-gray-900 dark:text-white line-clamp-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 flex-1 min-h-[2.5rem] font-title">
                    {{ entry.title }}
                  </h3>
                  <UBadge color="primary" variant="soft" size="xs" class="flex-shrink-0">
                    <UIcon name="i-heroicons-eye" class="w-3 h-3" />
                    <span class="text-[10px]">{{ entry.views }}</span>
                  </UBadge>
                </div>
                <p class="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
                  {{ entry.excerpt }}
                </p>
              </div>
            </UCard>
          </NuxtLink>
        </div>
      </div>

      <!-- All Categories -->
      <div v-if="activeTab === 2">
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mt-6">
          <NuxtLink 
            v-for="category in categories" 
            :key="category.name" 
            :to="`/categories/${category.name}`"
            class="group"
          >
            <UCard class="h-full hover:ring-2 hover:ring-primary-500 transition-all hover:-translate-y-1">
              <div class="flex items-center gap-3">
                <div class="p-2 rounded-lg bg-primary-100 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400 group-hover:scale-110 transition-transform">
                  <UIcon :name="category.icon" class="w-6 h-6" />
                </div>
                <div>
                  <h3 class="font-bold text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 font-title">
                    {{ category.name }}
                  </h3>
                  <p class="text-xs text-gray-500 dark:text-gray-400">{{ category.count }} entries</p>
                </div>
              </div>
            </UCard>
          </NuxtLink>
        </div>
      </div>
    </UContainer>
  </div>
</template>
