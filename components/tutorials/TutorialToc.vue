<script setup lang="ts">
interface TocItem {
  id: string
  text: string
  level: number
}

const props = defineProps<{
  content: string
}>()

// Extract headings from markdown content
const tocItems = computed<TocItem[]>(() => {
  if (!props.content) return []
  
  const headingRegex = /^(#{2,3})\s+(.+)$/gm
  const items: TocItem[] = []
  let match
  
  while ((match = headingRegex.exec(props.content)) !== null) {
    const level = match[1].length
    const text = match[2].trim()
    // Generate ID from text (same as markdown-it default behavior)
    const id = text
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
    
    items.push({ id, text, level })
  }
  
  return items
})

// Scroll to heading
const scrollToHeading = (id: string) => {
  const element = document.getElementById(id)
  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'start' })
    // Update URL hash without scrolling again
    history.pushState(null, '', `#${id}`)
  }
}

// Track active heading
const activeId = ref('')

onMounted(() => {
  // Handle initial hash
  const hash = window.location.hash.slice(1)
  if (hash) {
    activeId.value = hash
    nextTick(() => {
      const element = document.getElementById(hash)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    })
  }
  
  // Intersection observer for active heading tracking
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          activeId.value = entry.target.id
        }
      })
    },
    { rootMargin: '-20% 0% -70% 0%' }
  )
  
  // Observe all headings
  tocItems.value.forEach(item => {
    const element = document.getElementById(item.id)
    if (element) {
      observer.observe(element)
    }
  })
  
  onUnmounted(() => {
    observer.disconnect()
  })
})
</script>

<template>
  <aside v-if="tocItems.length > 0" class="w-full">
    <h3 class="text-xs font-bold text-gray-900 dark:text-white mb-3 font-title uppercase tracking-wider">
      {{ $t('tutorials.tableOfContents') }}
    </h3>
    <nav class="space-y-1">
      <button
        v-for="item in tocItems"
        :key="item.id"
        @click="scrollToHeading(item.id)"
        class="block w-full text-left text-xs py-1 transition-colors"
        :class="[
          item.level === 3 ? 'pl-4' : '',
          activeId === item.id 
            ? 'text-primary-600 dark:text-primary-400 font-medium' 
            : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
        ]"
      >
        {{ item.text }}
      </button>
    </nav>
  </aside>
</template>


