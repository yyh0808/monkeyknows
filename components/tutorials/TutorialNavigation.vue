<script setup lang="ts">
interface NavItem {
  slug: string
  title: string
  order: number
}

const props = defineProps<{
  topicSlug: string
  prev: NavItem | null
  next: NavItem | null
}>()

const getArticleUrl = (article: NavItem) => {
  return `/tutorials/${props.topicSlug}/${article.order}-${article.slug}`
}
</script>

<template>
  <div class="flex flex-col sm:flex-row gap-4 pt-8 mt-8 border-t border-gray-200 dark:border-gray-700">
    <!-- Previous Article -->
    <NuxtLink
      v-if="prev"
      :to="getArticleUrl(prev)"
      class="flex-1 group p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-primary-500 dark:hover:border-primary-500 transition-colors"
    >
      <div class="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mb-1">
        <UIcon name="i-heroicons-arrow-left" class="w-3 h-3" />
        {{ $t('tutorials.previous') }}
      </div>
      <div class="text-sm font-medium text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 line-clamp-1">
        {{ prev.title }}
      </div>
    </NuxtLink>
    <div v-else class="flex-1"></div>

    <!-- Next Article -->
    <NuxtLink
      v-if="next"
      :to="getArticleUrl(next)"
      class="flex-1 group p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-primary-500 dark:hover:border-primary-500 transition-colors text-right"
    >
      <div class="flex items-center justify-end gap-2 text-xs text-gray-500 dark:text-gray-400 mb-1">
        {{ $t('tutorials.next') }}
        <UIcon name="i-heroicons-arrow-right" class="w-3 h-3" />
      </div>
      <div class="text-sm font-medium text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 line-clamp-1">
        {{ next.title }}
      </div>
    </NuxtLink>
    <div v-else class="flex-1"></div>
  </div>
</template>


