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
const route = useRoute()
const router = useRouter()

// Active tag filter
const activeTag = ref((route.query.tag as string) || '')

// Fetch topics
const { data, pending } = await useFetch<TopicsResponse>('/api/tutorials', {
  query: { 
    locale: locale.value,
    tag: activeTag
  },
  watch: [locale, activeTag]
})

// Filter by tag
const filterByTag = (tag: string) => {
  if (activeTag.value === tag) {
    activeTag.value = ''
    router.push({ query: {} })
  } else {
    activeTag.value = tag
    router.push({ query: { tag } })
  }
}

// Watch route query changes
watch(() => route.query.tag, (newTag) => {
  activeTag.value = (newTag as string) || ''
})
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950">
    <!-- Hero Banner -->
    <TutorialsTutorialHero />

    <UContainer class="py-8">
      <!-- Tag Filters -->
      <div v-if="data?.tags?.length" class="mb-8">
        <div class="flex flex-wrap gap-2">
          <UButton
            :color="activeTag === '' ? 'primary' : 'gray'"
            :variant="activeTag === '' ? 'solid' : 'soft'"
            size="xs"
            @click="filterByTag('')"
          >
            {{ $t('tutorials.allTopics') }}
          </UButton>
          <UButton
            v-for="tag in data.tags"
            :key="tag"
            :color="activeTag === tag ? 'primary' : 'gray'"
            :variant="activeTag === tag ? 'solid' : 'soft'"
            size="xs"
            @click="filterByTag(tag)"
          >
            {{ tag }}
          </UButton>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="pending" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <USkeleton v-for="i in 8" :key="i" class="h-48" />
      </div>

      <!-- Topics Grid -->
      <div v-else-if="data?.topics?.length" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <TutorialsTutorialCard
          v-for="topic in data.topics"
          :key="topic.slug"
          :topic="topic"
        />
      </div>

      <!-- Empty State -->
      <div v-else class="text-center py-12">
        <UIcon name="i-heroicons-academic-cap" class="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h2 class="text-xl font-medium text-gray-900 dark:text-white">{{ $t('tutorials.noTopics') }}</h2>
        <p class="text-gray-500 mt-2">{{ $t('tutorials.noTopicsDesc') }}</p>
      </div>
    </UContainer>
  </div>
</template>


