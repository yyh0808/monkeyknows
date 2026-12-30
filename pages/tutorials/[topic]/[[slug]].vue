<script setup lang="ts">
import MarkdownIt from 'markdown-it'

interface Article {
  slug: string
  topicSlug: string
  title: string
  content: string
  locale: string
  order: number
  createdAt: string
  updatedAt: string
}

interface SidebarItem {
  slug: string
  title: string
  order: number
  isCurrent: boolean
}

interface NavItem {
  slug: string
  title: string
  order: number
}

interface Topic {
  slug: string
  title: string
  description: string
  icon: string
}

interface ArticleResponse {
  topic: Topic
  article: Article
  navigation: {
    prev: NavItem | null
    next: NavItem | null
  }
  sidebar: SidebarItem[]
}

interface TopicResponse {
  topic: Topic & { tags: string[] }
  articles: SidebarItem[]
  totalArticles: number
}

const route = useRoute()
const router = useRouter()
const { locale } = useI18n()

// Add IDs to headings for TOC navigation
function createMarkdownRenderer() {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true
  })

  md.renderer.rules.heading_open = (tokens, idx) => {
    const token = tokens[idx]
    const level = token.tag
    const nextToken = tokens[idx + 1]
    const text = nextToken?.content || ''
    const id = text
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
    return `<${level} id="${id}">`
  }
  
  return md
}

const md = createMarkdownRenderer()

const topicSlug = computed(() => route.params.topic as string)
const articleSlug = computed(() => route.params.slug as string | undefined)

// If no article slug, fetch topic to redirect to first article
const { data: topicData } = await useFetch<TopicResponse>(`/api/tutorials/${topicSlug.value}`, {
  query: { locale: locale.value },
  immediate: !articleSlug.value
})

// Redirect to first article if no slug provided
if (!articleSlug.value && topicData.value?.articles?.length) {
  const firstArticle = topicData.value.articles[0]
  await navigateTo(`/tutorials/${topicSlug.value}/${firstArticle.order}-${firstArticle.slug}`, { replace: true })
}

// Parse article slug to extract order and actual slug
const parsedSlug = computed(() => {
  if (!articleSlug.value) return null
  const match = articleSlug.value.match(/^(\d+)-(.+)$/)
  if (match) {
    return { order: parseInt(match[1]), slug: match[2] }
  }
  // Fallback: treat the whole thing as slug
  return { order: null, slug: articleSlug.value }
})

// Fetch article data
const { data, pending, error } = await useFetch<ArticleResponse>(
  () => `/api/tutorials/${topicSlug.value}/${parsedSlug.value?.slug || ''}`,
  {
    query: { locale: locale.value },
    watch: [locale, () => route.params.slug]
  }
)

// Parse markdown and split into segments (html and code blocks)
interface ContentSegment {
  type: 'html' | 'code'
  content: string
  lang?: string
}

// Parse markdown content and extract code blocks
function parseMarkdownContent(markdownContent: string): ContentSegment[] {
  if (!markdownContent) return []
  
  const segments: ContentSegment[] = []
  
  // Regex to match fenced code blocks
  const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g
  
  let lastIndex = 0
  let match
  
  while ((match = codeBlockRegex.exec(markdownContent)) !== null) {
    // Add HTML content before this code block
    const beforeCode = markdownContent.slice(lastIndex, match.index)
    if (beforeCode.trim()) {
      const html = md.render(beforeCode)
      if (html.trim()) {
        segments.push({ type: 'html', content: html })
      }
    }
    
    // Add code block
    const lang = match[1] || ''
    const code = match[2].replace(/^\n+|\n+$/g, '') // Trim leading/trailing newlines
    segments.push({ type: 'code', content: code, lang })
    
    lastIndex = match.index + match[0].length
  }
  
  // Add remaining HTML content after last code block
  const remainingContent = markdownContent.slice(lastIndex)
  if (remainingContent.trim()) {
    const html = md.render(remainingContent)
    if (html.trim()) {
      segments.push({ type: 'html', content: html })
    }
  }
  
  return segments
}

const contentSegments = computed<ContentSegment[]>(() => {
  if (!data.value?.article?.content) return []
  return parseMarkdownContent(data.value.article.content)
})

// Handle hash scrolling on mount and route change
onMounted(() => {
  if (route.hash) {
    nextTick(() => {
      const id = route.hash.slice(1)
      const element = document.getElementById(id)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    })
  }
})

watch(() => route.hash, (newHash) => {
  if (newHash) {
    nextTick(() => {
      const id = newHash.slice(1)
      const element = document.getElementById(id)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    })
  }
})

// SEO
useHead({
  title: computed(() => data.value?.article?.title || 'Tutorial')
})
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950">
    <!-- Loading State -->
    <div v-if="pending" class="container mx-auto px-4 py-8">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-3">
          <USkeleton class="h-64" />
        </div>
        <div class="lg:col-span-7">
          <USkeleton class="h-96" />
        </div>
        <div class="lg:col-span-2">
          <USkeleton class="h-48" />
        </div>
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="container mx-auto px-4 py-20 text-center">
      <UIcon name="i-heroicons-exclamation-triangle" class="w-16 h-16 text-red-500 mx-auto mb-4" />
      <h2 class="text-xl font-medium text-gray-900 dark:text-white">{{ $t('tutorials.articleNotFound') }}</h2>
      <p class="text-gray-500 mt-2">{{ $t('tutorials.articleNotFoundDesc') }}</p>
      <UButton to="/tutorials" color="primary" variant="soft" class="mt-6">
        {{ $t('tutorials.backToTopics') }}
      </UButton>
    </div>

    <!-- Content -->
    <div v-else-if="data" class="container mx-auto px-4 py-8">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Left Sidebar - Article List -->
        <aside class="lg:col-span-3 order-2 lg:order-1">
          <div class="sticky top-20">
            <TutorialsTutorialSidebar
              :topic="data.topic"
              :articles="data.sidebar"
            />
          </div>
        </aside>

        <!-- Main Content -->
        <main class="lg:col-span-7 order-1 lg:order-2">
          <article class="bg-white dark:bg-gray-900 rounded-lg shadow-sm p-6">
            <!-- Article Title -->
            <h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-4 font-title">
              {{ data.article.title }}
            </h1>

            <!-- Meta Info -->
            <div class="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 mb-6 pb-4 border-b border-gray-200 dark:border-gray-700">
              <span class="flex items-center gap-1">
                <UIcon name="i-heroicons-calendar" class="w-3.5 h-3.5" />
                {{ new Date(data.article.updatedAt).toLocaleDateString() }}
              </span>
            </div>

            <!-- Article Content -->
            <div 
              class="prose prose-sm dark:prose-invert max-w-none
                prose-headings:font-title prose-headings:scroll-mt-20
                prose-h1:text-xl prose-h1:mt-6 prose-h1:mb-3 prose-h1:font-bold
                prose-h2:text-lg prose-h2:mt-8 prose-h2:mb-3 prose-h2:font-bold prose-h2:border-b prose-h2:border-gray-200 prose-h2:dark:border-gray-700 prose-h2:pb-2
                prose-h3:text-base prose-h3:mt-6 prose-h3:mb-2 prose-h3:font-bold
                prose-p:text-sm prose-p:leading-relaxed prose-p:my-3
                prose-li:text-sm prose-li:my-0.5
                prose-ul:my-3 prose-ol:my-3
                prose-code:text-xs prose-code:px-1.5 prose-code:py-0.5 prose-code:bg-gray-100 prose-code:dark:bg-gray-800 prose-code:rounded
                prose-blockquote:text-sm prose-blockquote:my-4 prose-blockquote:border-l-primary-500
                prose-a:text-primary-600 prose-a:no-underline hover:prose-a:underline
                prose-table:text-sm
                prose-img:rounded-lg prose-img:my-4"
            >
              <template v-for="(segment, index) in contentSegments" :key="index">
                <div v-if="segment.type === 'html'" v-html="segment.content" />
                <TutorialsCodeBlock 
                  v-else 
                  :code="segment.content" 
                  :lang="segment.lang" 
                />
              </template>
            </div>

            <!-- Navigation -->
            <TutorialsTutorialNavigation
              :topic-slug="data.topic.slug"
              :prev="data.navigation.prev"
              :next="data.navigation.next"
            />
          </article>
        </main>

        <!-- Right Sidebar - TOC -->
        <aside class="lg:col-span-2 order-3 hidden lg:block">
          <div class="sticky top-20">
            <TutorialsTutorialToc :content="data.article.content" />
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>


