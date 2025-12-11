<script setup lang="ts">
const search = ref('')
const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const { locale } = useI18n()

function handleSearch() {
  console.log('[HomeHero] handleSearch called, search value:', search.value)
  if (search.value) {
    console.log('[HomeHero] Navigating to /search with query:', search.value)
    router.push({ path: '/search', query: { q: search.value } })
  } else {
    console.log('[HomeHero] Search value is empty, not navigating')
  }
}

function handleCreateEntry() {
  if (!auth.isLoggedIn) {
    // Redirect to login with return URL
    router.push({
      path: '/auth/login',
      query: { redirect: '/editor' }
    })
  } else {
    router.push('/editor')
  }
}

const isLoadingRandom = ref(false)

async function handleRandomPage() {
  if (isLoadingRandom.value) return
  
  isLoadingRandom.value = true
  try {
    const data = await $fetch<{ slug: string; url: string }>('/api/entries/random', {
      query: { locale: locale.value }
    })
    if (data?.url) {
      router.push(data.url)
    }
  } catch (error) {
    console.error('Failed to get random page:', error)
  } finally {
    isLoadingRandom.value = false
  }
}

const isMac = ref(false)
onMounted(() => {
  isMac.value = navigator.platform.toUpperCase().indexOf('MAC') >= 0
})
</script>

<template>
  <div class="relative py-12 sm:py-16 overflow-hidden">
    <!-- Background decoration -->
    <div class="absolute inset-0 -z-10 transform-gpu overflow-hidden blur-3xl" aria-hidden="true">
      <div class="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-primary-200 to-primary-400 opacity-30 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]" style="clip-path: polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)" />
    </div>

    <UContainer class="text-center relative z-10">
      <h1 class="text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-4xl mb-4 font-title">
        {{ $t('home.heroTitle') }}
      </h1>
      <p class="text-base leading-7 text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
        {{ $t('home.heroSubtitle') }}
      </p>
      
      
      <form @submit.prevent="handleSearch" class="mt-6 max-w-xl mx-auto flex gap-x-3">
        <div class="relative flex-auto">
          <UInput
            v-model="search"
            icon="i-heroicons-magnifying-glass-20-solid"
            size="md"
            :placeholder="$t('home.searchPlaceholder')"
            class="w-full shadow-sm"
          >
            <template #trailing>
              <div class="flex items-center gap-0.5 text-gray-500 dark:text-gray-400">
                <UKbd size="xs">{{ isMac ? '⌘' : 'Ctrl' }}</UKbd>
                <UKbd size="xs">K</UKbd>
              </div>
            </template>
          </UInput>
        </div>
        <UButton type="submit" size="md" color="primary">
          {{ $t('nav.search') }}
        </UButton>
      </form>

      <div class="mt-6 flex justify-center gap-4">
         <UButton @click="handleCreateEntry" variant="soft" size="sm" icon="i-heroicons-plus">{{ $t('nav.createEntry') }}</UButton>
         <UButton 
           @click="handleRandomPage" 
           variant="ghost" 
           size="sm" 
           :icon="isLoadingRandom ? 'i-heroicons-arrow-path' : 'i-heroicons-arrow-path'"
           :loading="isLoadingRandom"
         >
           {{ $t('home.randomPage') }}
         </UButton>
      </div>
    </UContainer>
  </div>
</template>
