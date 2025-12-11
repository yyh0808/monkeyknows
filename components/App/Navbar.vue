<script setup lang="ts">
const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const colorMode = useColorMode()

const isDark = computed({
  get: () => colorMode.value === 'dark',
  set: () => colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
})

const isOpen = ref(false)
const searchQuery = ref('')
const { locale, locales, setLocale } = useI18n()

const availableLocales = computed(() => {
  return (locales.value as any[]).map(l => ({
    label: l.name,
    click: () => setLocale(l.code)
  }))
})

const languageItems = computed(() => [
  availableLocales.value
])

// Check if on homepage (supports multilingual routes like /zh, /fr, etc.)
const isHomePage = computed(() => {
  const path = route.path
  // Home is either '/' or '/{locale}' where locale is a 2-letter code
  return path === '/' || /^\/[a-z]{2}$/.test(path)
})

// Search handler
const handleSearch = () => {
  console.log('[Navbar] handleSearch called, query:', searchQuery.value)
  if (searchQuery.value.trim()) {
    console.log('[Navbar] Navigating to /search with query:', searchQuery.value)
    router.push({ path: '/search', query: { q: searchQuery.value } })
    isOpen.value = false
  } else {
    console.log('[Navbar] Query is empty, not navigating')
  }
}

// Keyboard shortcut
onMounted(() => {
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault()
      
      // On homepage, focus the Hero banner search
      if (isHomePage.value) {
        const heroInput = document.querySelector('input[placeholder="Search for concepts, tools, or errors..."]') as HTMLInputElement
        if (heroInput) {
          heroInput.focus()
          return
        }
      }
      
      // On other pages, focus the Navbar search
      const navbarInput = document.querySelector('input[placeholder="Search..."]') as HTMLInputElement
      if (navbarInput) {
        navbarInput.focus()
      }
    }
  })
})

// Get user initials for avatar
const getUserInitials = (username?: string) => {
  if (!username) return '?'
  return username.charAt(0).toUpperCase()
}

const items = computed(() => [
  [{
    label: 'Profile',
    avatar: auth.user?.avatar_url
      ? { src: auth.user.avatar_url }
      : undefined,
    chip: !auth.user?.avatar_url
      ? { text: getUserInitials(auth.user?.username), color: 'primary' as const }
      : undefined,
    click: () => {
      router.push('/user/profile')
    }
  }],
  [{
    label: 'Sign out',
    icon: 'i-heroicons-arrow-left-on-rectangle',
    click: async () => {
      auth.logout()
      router.push('/')
    }
  }]
])



const isMac = ref(false)
onMounted(() => {
  isMac.value = navigator.platform.toUpperCase().indexOf('MAC') >= 0
})

// Categories for navigation
const categories = [
  { name: 'Frontend', icon: 'i-heroicons-computer-desktop' },
  { name: 'Backend', icon: 'i-heroicons-server' },
  { name: 'DevOps', icon: 'i-heroicons-cloud' },
  { name: 'Mobile', icon: 'i-heroicons-device-phone-mobile' },
  { name: 'Database', icon: 'i-heroicons-circle-stack' },
  { name: 'Security', icon: 'i-heroicons-shield-check' },
  { name: 'AI', icon: 'i-heroicons-cpu-chip' },
  { name: 'Cloud', icon: 'i-heroicons-globe-alt' },
]

// Responsive category display
const navbarContainerRef = ref<HTMLElement | null>(null)
const categoryNavRef = ref<HTMLElement | null>(null)
const searchContainerRef = ref<HTMLElement | null>(null)
const visibleCategoryCount = ref(4)

const visibleCategories = computed(() => categories.slice(0, visibleCategoryCount.value))

// Calculate how many categories can fit
const updateVisibleCategories = () => {
  if (!navbarContainerRef.value || !categoryNavRef.value) return
  
  // Get the full navbar width
  const navbarWidth = navbarContainerRef.value.offsetWidth
  
  // Logo width (approximate)
  const logoWidth = 250
  
  // Search container width (only if visible, i.e., not on homepage)
  const searchWidth = !isHomePage.value && searchContainerRef.value 
    ? searchContainerRef.value.offsetWidth 
    : 0
  
  // Right side items (theme toggle + user menu, approximate)
  const rightItemsWidth = 150
  
  // Calculate available width for categories
  const availableWidth = navbarWidth - logoWidth - searchWidth - rightItemsWidth - 40 // 40px for padding/margins
  
  // "All Categories" button width
  const allCategoriesWidth = 145
  
  // Each category button width (approximate with icon)
  const categoryButtonWidth = 115
  const spacing = 8
  
  const widthForCategories = availableWidth - allCategoriesWidth
  const maxCategories = Math.floor(widthForCategories / (categoryButtonWidth + spacing))
  
  visibleCategoryCount.value = Math.min(Math.max(2, maxCategories), categories.length)
  
  console.log('[Navbar] Available width:', availableWidth, 'Max categories:', maxCategories, 'Visible:', visibleCategoryCount.value)
}

onMounted(() => {
  // Delay to ensure DOM is ready
  setTimeout(() => {
    updateVisibleCategories()
  }, 100)
  window.addEventListener('resize', updateVisibleCategories)
})

onUnmounted(() => {
  window.removeEventListener('resize', updateVisibleCategories)
})

// Re-calculate when homepage status changes
watch(isHomePage, () => {
  setTimeout(updateVisibleCategories, 100)
})
</script>

<template>
  <header class="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
    <div ref="navbarContainerRef" class="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
      <NuxtLink to="/" class="text-xl font-bold flex items-center gap-2 flex-shrink-0 font-title">
        <img :src="isDark ? '/monkey-knows-nav-dark.png' : '/monkey-knows-nav.png'" alt="Monkey Knows" class="h-8 w-auto" />
        {{ $t('nav.home') }}
      </NuxtLink>

      <!-- Category Navigation -->
      <div ref="categoryNavRef" class="hidden lg:flex items-center gap-2 flex-shrink-0">
        <NuxtLink to="/tutorials">
          <UButton 
            color="gray" 
            variant="ghost" 
            size="xs"
            icon="i-heroicons-academic-cap"
          >
            {{ $t('nav.tutorials') }}
          </UButton>
        </NuxtLink>

        <NuxtLink to="/categories">
          <UButton 
            color="gray" 
            variant="ghost" 
            size="xs"
            icon="i-heroicons-squares-2x2"
          >
            {{ $t('nav.categories') }}
          </UButton>
        </NuxtLink>
        
        <NuxtLink 
          v-for="category in visibleCategories" 
          :key="category.name" 
          :to="`/categories/${category.name}`"
        >
          <UButton 
            color="gray" 
            variant="ghost" 
            size="xs"
            :icon="category.icon"
          >
            {{ category.name }}
          </UButton>
        </NuxtLink>
      </div>

      <!-- Only show search on non-homepage routes -->
      <div ref="searchContainerRef" v-if="!isHomePage" class="flex-1 max-w-xl mx-4 min-w-[200px]">
        <UInput
          v-model="searchQuery"
          icon="i-heroicons-magnifying-glass-20-solid"
          color="white"
          variant="outline"
          size="sm"
          :placeholder="$t('nav.search')"
          :ui="{ icon: { trailing: { pointer: '' } } }"
          @keyup.enter="handleSearch"
        >
          <template #trailing>
            <div class="flex items-center gap-0.5">
              <UKbd>{{ isMac ? '⌘' : 'Ctrl' }}</UKbd>
              <UKbd>K</UKbd>
            </div>
          </template>
        </UInput>
      </div>

      <div class="flex items-center gap-4">
        <UDropdown :items="languageItems" :popper="{ placement: 'bottom-end' }">
          <UButton color="gray" variant="ghost" icon="i-heroicons-language" />
        </UDropdown>

        <UButton
          :icon="isDark ? 'i-heroicons-moon-20-solid' : 'i-heroicons-sun-20-solid'"
          color="gray"
          variant="ghost"
          aria-label="Theme"
          @click="isDark = !isDark"
        />

        <template v-if="auth.user">
           <UButton to="/editor" icon="i-heroicons-plus" color="primary" variant="soft" class="mr-2">{{ $t('nav.createEntry') }}</UButton>
           <UDropdown :items="items" :popper="{ placement: 'bottom-start' }">
            <UAvatar
              v-if="auth.user.avatar_url"
              :src="auth.user.avatar_url"
              :alt="auth.user.username"
            />
            <UAvatar
              v-else
              :alt="auth.user.username"
            />
          </UDropdown>
        </template>
        <template v-else>
          <UButton to="/auth/login" variant="ghost">{{ $t('nav.login') }}</UButton>
          <UButton to="/auth/register" color="primary">{{ $t('nav.register') }}</UButton>
        </template>
      </div>
    </div>
  </header>
</template>
