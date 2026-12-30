<script setup lang="ts">
interface Topic {
  slug: string
  title: string
  description: string
  icon: string
  tags: string[]
  articleCount: number
}

interface TopicsResponse {
  topics: Topic[]
  tags: string[]
  total: number
}

const { locale } = useI18n()

// Fetch top tutorials (limit to 4 most popular/recent)
const { data, pending } = await useFetch<TopicsResponse>('/api/tutorials', {
  query: { locale: locale.value },
  watch: [locale]
})

// Get first 4 topics as "popular" tutorials
const popularTopics = computed(() => {
  return data.value?.topics?.slice(0, 4) || []
})
</script>

<template>
  <section class="py-12 bg-gray-50 dark:bg-gray-900/50">
    <UContainer>
      <!-- Section Header -->
      <div class="flex items-center justify-between mb-8">
        <div>
          <h2 class="text-xl font-bold text-gray-900 dark:text-white font-title flex items-center gap-2">
            <UIcon name="i-heroicons-academic-cap" class="w-6 h-6 text-primary-500" />
            {{ $t('home.popularTutorials') }}
          </h2>
          <p class="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {{ $t('home.popularTutorialsDesc') }}
          </p>
        </div>
        <NuxtLink to="/tutorials">
          <UButton color="primary" variant="soft" size="sm" icon="i-heroicons-arrow-right">
            {{ $t('home.moreTutorials') }}
          </UButton>
        </NuxtLink>
      </div>

      <!-- Loading State -->
      <div v-if="pending" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <USkeleton v-for="i in 4" :key="i" class="h-40 rounded-lg" />
      </div>

      <!-- Tutorials Grid -->
      <div v-else-if="popularTopics.length" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <NuxtLink
          v-for="topic in popularTopics"
          :key="topic.slug"
          :to="`/tutorials/${topic.slug}`"
          class="group"
        >
          <UCard
            class="h-full transition-all duration-200 hover:shadow-md hover:border-primary-300 dark:hover:border-primary-600"
            :ui="{ 
              body: { padding: 'p-4' },
              ring: 'ring-1 ring-gray-200 dark:ring-gray-800'
            }"
          >
            <div class="flex flex-col h-full">
              <!-- Icon and Title -->
              <div class="flex items-start gap-3 mb-3">
                <div class="flex-shrink-0 w-10 h-10 rounded-lg bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center">
                  <UIcon :name="topic.icon || 'i-heroicons-book-open'" class="w-5 h-5 text-primary-600 dark:text-primary-400" />
                </div>
                <div class="flex-1 min-w-0">
                  <h3 class="font-semibold text-sm text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors truncate">
                    {{ topic.title }}
                  </h3>
                  <p class="text-xs text-gray-500 dark:text-gray-400">
                    {{ topic.articleCount }} {{ $t('tutorials.articles') }}
                  </p>
                </div>
              </div>

              <!-- Description -->
              <p class="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 flex-grow">
                {{ topic.description }}
              </p>

              <!-- Tags -->
              <div class="flex flex-wrap gap-1 mt-3">
                <UBadge
                  v-for="tag in topic.tags.slice(0, 2)"
                  :key="tag"
                  color="gray"
                  variant="soft"
                  size="xs"
                >
                  {{ tag }}
                </UBadge>
              </div>
            </div>
          </UCard>
        </NuxtLink>
      </div>

      <!-- Empty State -->
      <div v-else class="text-center py-8">
        <UIcon name="i-heroicons-academic-cap" class="w-10 h-10 text-gray-400 mx-auto mb-2" />
        <p class="text-sm text-gray-500">{{ $t('tutorials.noTopics') }}</p>
      </div>
    </UContainer>
  </section>
</template>


