<script setup lang="ts">
// Mock data for now, can be replaced with API call
const popularTags = [
  { label: 'JavaScript', count: 120 },
  { label: 'Vue.js', count: 85 },
  { label: 'Nuxt', count: 70 },
  { label: 'Tailwind CSS', count: 65 },
  { label: 'TypeScript', count: 60 },
  { label: 'React', count: 55 },
  { label: 'Node.js', count: 50 },
  { label: 'Docker', count: 45 },
  { label: 'Git', count: 40 },
  { label: 'API Design', count: 35 },
]
</script>

<template>
  <div class="py-8 border-y border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50">
    <UContainer>
      <div class="flex flex-col md:flex-row items-center gap-4">
        <div class="flex items-center gap-2 text-gray-500 dark:text-gray-400 whitespace-nowrap">
          <UIcon name="i-heroicons-fire" class="w-5 h-5 text-orange-500" />
          <span class="font-medium text-sm uppercase tracking-wider">{{ $t('home.popularCategories') }}:</span>
        </div>
        
        <div class="flex flex-wrap gap-2">
          <UButton
            v-for="tag in popularTags"
            :key="tag.label"
            :to="`/search?q=${tag.label}`"
            color="gray"
            variant="soft"
            size="sm"
            class="hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-900/50 dark:hover:text-primary-400 transition-colors"
          >
            #{{ tag.label }}
          </UButton>
        </div>
      </div>
    </UContainer>
  </div>
</template>
