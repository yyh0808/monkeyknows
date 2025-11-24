<script setup lang="ts">
// Mock tags (replace with API call)
const tags = [
  { name: 'JavaScript', count: 150 },
  { name: 'TypeScript', count: 120 },
  { name: 'Vue', count: 90 },
  { name: 'React', count: 85 },
  { name: 'Nuxt', count: 70 },
  { name: 'Tailwind', count: 65 },
  { name: 'Node.js', count: 60 },
  { name: 'Docker', count: 55 },
  { name: 'Git', count: 50 },
  { name: 'API', count: 45 },
  { name: 'CSS', count: 40 },
  { name: 'HTML', count: 35 },
  { name: 'Testing', count: 30 },
  { name: 'Jest', count: 25 },
  { name: 'Vitest', count: 20 },
  { name: 'Cypress', count: 15 },
  { name: 'AWS', count: 10 },
  { name: 'Azure', count: 5 },
]

// Sort tags by count desc
tags.sort((a, b) => b.count - a.count)
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950 py-12">
    <UContainer>
      <div class="text-center mb-12">
        <h1 class="text-4xl font-bold text-gray-900 dark:text-white mb-4 font-title">Browse Tags</h1>
        <p class="text-xl text-gray-600 dark:text-gray-400">Explore content by keywords</p>
      </div>

      <UCard>
        <div class="flex flex-wrap justify-center gap-3 p-4">
          <UButton
            v-for="tag in tags"
            :key="tag.name"
            :to="`/search?q=${tag.name}`"
            :size="tag.count > 100 ? 'xl' : tag.count > 50 ? 'lg' : 'md'"
            :color="tag.count > 100 ? 'primary' : 'gray'"
            variant="soft"
            class="rounded-full transition-all hover:scale-105"
          >
            {{ tag.name }}
            <UBadge :color="tag.count > 100 ? 'white' : 'gray'" variant="solid" size="xs" class="ml-1 rounded-full">
              {{ tag.count }}
            </UBadge>
          </UButton>
        </div>
      </UCard>
    </UContainer>
  </div>
</template>
