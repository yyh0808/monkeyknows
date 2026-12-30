<script setup lang="ts">
interface Topic {
  slug: string
  title: string
  description: string
  icon: string
  tags: string[]
  articleCount: number
}

defineProps<{
  topic: Topic
}>()
</script>

<template>
  <NuxtLink :to="`/tutorials/${topic.slug}`" class="group block h-full">
    <UCard 
      class="h-full hover:ring-2 hover:ring-primary-500 transition-all hover:-translate-y-0.5" 
      :ui="{ body: { base: 'h-full flex flex-col', padding: 'p-4 sm:p-5' } }"
    >
      <div class="flex flex-col h-full gap-3">
        <!-- Icon and Title -->
        <div class="flex items-start gap-3">
          <div class="flex-shrink-0 w-10 h-10 rounded-lg bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center">
            <UIcon :name="topic.icon" class="w-6 h-6 text-primary-500" />
          </div>
          <div class="flex-1 min-w-0">
            <h3 class="text-sm font-bold text-gray-900 dark:text-white line-clamp-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 font-title leading-tight">
              {{ topic.title }}
            </h3>
            <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {{ topic.articleCount }} {{ $t('tutorials.articles') }}
            </p>
          </div>
        </div>

        <!-- Description -->
        <p class="text-xs text-gray-600 dark:text-gray-400 line-clamp-3 leading-relaxed flex-1">
          {{ topic.description }}
        </p>

        <!-- Tags -->
        <div class="flex flex-wrap gap-1 pt-2 mt-auto border-t border-gray-100 dark:border-gray-800/50">
          <UBadge
            v-for="tag in topic.tags.slice(0, 3)"
            :key="tag"
            color="gray"
            variant="soft"
            size="xs"
            class="text-[9px] px-1.5 py-0.5"
          >
            {{ tag }}
          </UBadge>
        </div>
      </div>
    </UCard>
  </NuxtLink>
</template>


