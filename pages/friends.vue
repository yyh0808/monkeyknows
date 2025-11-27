<script setup lang="ts">
const { t } = useI18n()

useHead({
  title: t('friends.title'),
  meta: [
    { name: 'description', content: t('friends.desc') }
  ]
})

interface FriendLink {
  name: string
  url: string
  description: string
  avatar: string
}

// Fetch friends data
const { data: allFriends } = await useFetch<FriendLink[]>('/friends.json')

// Pagination
const page = ref(1)
const pageSize = 100
const totalFriends = computed(() => allFriends.value?.length || 0)

const paginatedFriends = computed(() => {
  if (!allFriends.value) return []
  const start = (page.value - 1) * pageSize
  const end = start + pageSize
  return allFriends.value.slice(start, end)
})
</script>

<template>
  <div class="container mx-auto px-4 py-12">
    <div class="text-center mb-12 space-y-4">
      <h1 class="text-4xl font-bold font-title text-zinc-900 dark:text-zinc-100">{{ $t('friends.title') }}</h1>
      <p class="text-xl text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto">
        {{ $t('friends.desc') }}
      </p>
    </div>

    <!-- Friends Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 mb-8">
      <a 
        v-for="(friend, index) in paginatedFriends" 
        :key="index"
        :href="friend.url"
        target="_blank"
        rel="noopener noreferrer"
        class="group block h-full"
      >
        <UCard class="h-full hover:ring-2 hover:ring-primary-500 transition-all duration-200 hover:-translate-y-1">
          <div class="flex flex-col items-center text-center space-y-3">
            <UAvatar 
              :src="friend.avatar" 
              :alt="friend.name" 
              size="lg"
              class="ring-2 ring-gray-100 dark:ring-gray-800 group-hover:ring-primary-500 transition-colors"
            />
            <div>
              <h3 class="font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-primary-500 transition-colors">
                {{ friend.name }}
              </h3>
              <p class="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 mt-1">
                {{ friend.description }}
              </p>
            </div>
          </div>
        </UCard>
      </a>
    </div>

    <!-- Pagination -->
    <div v-if="totalFriends > pageSize" class="flex justify-center mt-8">
      <UPagination v-model="page" :page-count="pageSize" :total="totalFriends" />
    </div>

    <!-- Apply Section -->
    <div class="mt-16 text-center bg-zinc-50 dark:bg-zinc-900 rounded-xl p-8 max-w-2xl mx-auto">
      <h2 class="text-2xl font-bold mb-2">{{ $t('friends.apply') }}</h2>
      <p class="text-zinc-600 dark:text-zinc-400 mb-6">{{ $t('friends.applyDesc') }}</p>
      <UButton to="/about" color="primary" variant="solid">
        {{ $t('about.contactTitle') }}
      </UButton>
    </div>
  </div>
</template>
