<script setup lang="ts">
// Mock categories with counts (replace with API call)
const categories = [
  { name: 'Frontend', count: 120, description: 'Client-side development technologies', icon: 'i-heroicons-computer-desktop' },
  { name: 'Backend', count: 85, description: 'Server-side logic and APIs', icon: 'i-heroicons-server' },
  { name: 'DevOps', count: 45, description: 'Deployment, CI/CD, and infrastructure', icon: 'i-heroicons-cloud' },
  { name: 'Mobile', count: 30, description: 'iOS and Android development', icon: 'i-heroicons-device-phone-mobile' },
  { name: 'Database', count: 60, description: 'SQL and NoSQL data storage', icon: 'i-heroicons-circle-stack' },
  { name: 'Security', count: 25, description: 'Web security and best practices', icon: 'i-heroicons-shield-check' },
  { name: 'AI', count: 15, description: 'Artificial Intelligence and ML', icon: 'i-heroicons-cpu-chip' },
  { name: 'Cloud', count: 40, description: 'Cloud computing services', icon: 'i-heroicons-globe-alt' },
]
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950 py-12">
    <UContainer>
      <div class="text-center mb-12">
        <h1 class="text-4xl font-bold text-gray-900 dark:text-white mb-4 font-title">Wiki Categories</h1>
        <p class="text-xl text-gray-600 dark:text-gray-400">Browse documentation by topic</p>
      </div>

      <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <NuxtLink 
          v-for="category in categories" 
          :key="category.name" 
          :to="`/categories/${category.name.toLowerCase()}`"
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
    </UContainer>
  </div>
</template>
