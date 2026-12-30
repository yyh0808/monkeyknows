<script setup lang="ts">
interface SidebarItem {
  slug: string
  title: string
  order: number
  isCurrent: boolean
}

interface Topic {
  slug: string
  title: string
  icon: string
}

const props = defineProps<{
  topic: Topic
  articles: SidebarItem[]
}>()

// Generate article URL with order prefix
const getArticleUrl = (article: SidebarItem) => {
  return `/tutorials/${props.topic.slug}/${article.order}-${article.slug}`
}
</script>

<template>
  <aside class="w-full">
    <!-- Topic Header -->
    <div class="mb-4 pb-3 border-b border-gray-200 dark:border-gray-700">
      <NuxtLink to="/tutorials" class="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 hover:text-primary-500 mb-2">
        <UIcon name="i-heroicons-arrow-left" class="w-3 h-3" />
        {{ $t('tutorials.backToTopics') }}
      </NuxtLink>
      <div class="flex items-center gap-2">
        <UIcon :name="topic.icon" class="w-5 h-5 text-primary-500" />
        <h2 class="text-sm font-bold text-gray-900 dark:text-white font-title truncate">
          {{ topic.title }}
        </h2>
      </div>
    </div>

    <!-- Articles List -->
    <nav class="space-y-1">
      <NuxtLink
        v-for="article in articles"
        :key="article.slug"
        :to="getArticleUrl(article)"
        class="flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors"
        :class="[
          article.isCurrent 
            ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 font-medium' 
            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
        ]"
      >
        <span class="flex-shrink-0 w-5 h-5 flex items-center justify-center text-xs font-medium rounded-full"
          :class="[
            article.isCurrent 
              ? 'bg-primary-500 text-white' 
              : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
          ]"
        >
          {{ article.order }}
        </span>
        <span class="truncate">{{ article.title }}</span>
      </NuxtLink>
    </nav>
  </aside>
</template>


