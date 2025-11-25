<script setup lang="ts">
import type { CategoryMeta } from '~/constants/categories'
import { CATEGORY_META, CATEGORY_META_MAP } from '~/constants/categories'

interface CategoryStat {
  slug: string
  name: string
  count: number
}

const { data: stats, pending } = await useFetch<CategoryStat[]>('/api/categories')

const categories = computed(() => {
  const statList = stats.value || []
  const statMap = new Map(statList.map(stat => [stat.slug, stat]))

  const presetCategories = CATEGORY_META.map(meta => ({
    ...meta,
    name: statMap.get(meta.slug)?.name || meta.name,
    count: statMap.get(meta.slug)?.count || 0
  }))

  const dynamicCategories = statList
    .filter(stat => !CATEGORY_META_MAP[stat.slug])
    .map(stat => ({
      slug: stat.slug,
      name: stat.name,
      count: stat.count,
      description: 'Community contributed category',
      icon: 'i-heroicons-folder'
    }) satisfies CategoryMeta & { count: number })

  return [...presetCategories, ...dynamicCategories].sort((a, b) => b.count - a.count)
})
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950 py-12">
    <UContainer>
      <div class="text-center mb-12">
        <h1 class="text-4xl font-bold text-gray-900 dark:text-white mb-4 font-title">Wiki Categories</h1>
        <p class="text-xl text-gray-600 dark:text-gray-400">Browse documentation by topic</p>
      </div>

      <div v-if="pending" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <UCard v-for="i in 6" :key="`skeleton-${i}`" class="h-full">
          <div class="flex items-start gap-4">
            <USkeleton class="w-12 h-12 rounded-xl" />
            <div class="flex-1 space-y-2">
              <USkeleton class="h-5 w-32" />
              <USkeleton class="h-4 w-24" />
              <USkeleton class="h-4 w-48" />
            </div>
          </div>
        </UCard>
      </div>

      <div v-else-if="categories.length" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <NuxtLink 
          v-for="category in categories" 
          :key="category.slug" 
          :to="`/categories/${category.slug}`"
          class="group"
        >
          <UCard class="h-full hover:ring-2 hover:ring-primary-500 transition-all hover:-translate-y-1">
            <div class="flex items-start gap-4">
              <div class="p-3 rounded-xl bg-primary-100 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400 group-hover:scale-110 transition-transform">
                <UIcon :name="category.icon" class="w-8 h-8" />
              </div>
              <div>
                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-1 group-hover:text-primary-600 dark:group-hover:text-primary-400 font-title">
                  {{ category.name }}
                </h3>
                <p class="text-sm text-gray-500 dark:text-gray-400 mb-2">{{ category.count }} entries</p>
                <p class="text-gray-600 dark:text-gray-300 text-sm">{{ category.description }}</p>
              </div>
            </div>
          </UCard>
        </NuxtLink>
      </div>

      <div v-else class="text-center py-16 border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-xl bg-white dark:bg-gray-900">
        <UIcon name="i-heroicons-folder" class="w-10 h-10 text-gray-400 mx-auto mb-4" />
        <p class="text-gray-600 dark:text-gray-300">暂时没有分类数据，请先创建词条。</p>
      </div>
    </UContainer>
  </div>
</template>
