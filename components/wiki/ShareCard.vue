<script setup lang="ts">
/**
 * Social Share Component
 * Provides buttons to share content on various social media platforms
 */

const props = defineProps<{
  title: string
  url?: string
}>()

const route = useRoute()
const config = useRuntimeConfig()

// Get the full URL of the current page
const shareUrl = computed(() => {
  if (props.url) return props.url
  
  // Build full URL from current route
  const baseUrl = typeof window !== 'undefined' 
    ? window.location.origin 
    : 'https://monkeyknows.wiki' // Fallback for SSR
  
  return `${baseUrl}${route.fullPath}`
})

// Encode for URL
const encodedUrl = computed(() => encodeURIComponent(shareUrl.value))
const encodedTitle = computed(() => encodeURIComponent(props.title))

// Social media share URLs
const shareLinks = computed(() => ({
  twitter: `https://twitter.com/intent/tweet?text=${encodedTitle.value}&url=${encodedUrl.value}`,
  facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl.value}`,
  linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl.value}`,
  reddit: `https://reddit.com/submit?url=${encodedUrl.value}&title=${encodedTitle.value}`,
  hackernews: `https://news.ycombinator.com/submitlink?u=${encodedUrl.value}&t=${encodedTitle.value}`,
  telegram: `https://t.me/share/url?url=${encodedUrl.value}&text=${encodedTitle.value}`,
  whatsapp: `https://wa.me/?text=${encodedTitle.value}%20${encodedUrl.value}`,
  email: `mailto:?subject=${encodedTitle.value}&body=${encodedUrl.value}`
}))

// Copy link to clipboard
const copied = ref(false)
const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(shareUrl.value)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch (err) {
    console.error('Failed to copy:', err)
  }
}

// Open share dialog
const openShare = (url: string) => {
  window.open(url, '_blank', 'width=600,height=400')
}
</script>

<template>
  <UCard>
    <template #header>
      <h3 class="text-sm font-bold font-title">{{ $t('wiki.share') }}</h3>
    </template>

    <div class="space-y-3">
      <!-- Primary Social Networks -->
      <div class="grid grid-cols-2 gap-2">
        <UButton
          color="gray"
          variant="soft"
          size="xs"
          block
          @click="openShare(shareLinks.twitter)"
        >
          <template #leading>
            <UIcon name="i-lucide-twitter" class="w-3.5 h-3.5" />
          </template>
          Twitter
        </UButton>

        <UButton
          color="gray"
          variant="soft"
          size="xs"
          block
          @click="openShare(shareLinks.facebook)"
        >
          <template #leading>
            <UIcon name="i-lucide-facebook" class="w-3.5 h-3.5" />
          </template>
          Facebook
        </UButton>

        <UButton
          color="gray"
          variant="soft"
          size="xs"
          block
          @click="openShare(shareLinks.linkedin)"
        >
          <template #leading>
            <UIcon name="i-lucide-linkedin" class="w-3.5 h-3.5" />
          </template>
          LinkedIn
        </UButton>

        <UButton
          color="gray"
          variant="soft"
          size="xs"
          block
          @click="openShare(shareLinks.reddit)"
        >
          <template #leading>
            <UIcon name="i-simple-icons-reddit" class="w-3.5 h-3.5" />
          </template>
          Reddit
        </UButton>
      </div>

      <!-- Developer Communities -->
      <div class="grid grid-cols-2 gap-2">
        <UButton
          color="gray"
          variant="soft"
          size="xs"
          block
          @click="openShare(shareLinks.hackernews)"
        >
          <template #leading>
            <UIcon name="i-simple-icons-ycombinator" class="w-3.5 h-3.5" />
          </template>
          HN
        </UButton>

        <UButton
          color="gray"
          variant="soft"
          size="xs"
          block
          @click="openShare(shareLinks.telegram)"
        >
          <template #leading>
            <UIcon name="i-lucide-send" class="w-3.5 h-3.5" />
          </template>
          Telegram
        </UButton>
      </div>

      <!-- Messaging & Email -->
      <div class="grid grid-cols-2 gap-2">
        <UButton
          color="gray"
          variant="soft"
          size="xs"
          block
          @click="openShare(shareLinks.whatsapp)"
        >
          <template #leading>
            <UIcon name="i-lucide-message-circle" class="w-3.5 h-3.5" />
          </template>
          WhatsApp
        </UButton>

        <UButton
          color="gray"
          variant="soft"
          size="xs"
          block
          tag="a"
          :href="shareLinks.email"
        >
          <template #leading>
            <UIcon name="i-heroicons-envelope" class="w-3.5 h-3.5" />
          </template>
          Email
        </UButton>
      </div>

      <!-- Copy Link -->
      <UButton
        :color="copied ? 'green' : 'gray'"
        variant="soft"
        size="xs"
        block
        @click="copyLink"
      >
        <template #leading>
          <UIcon :name="copied ? 'i-heroicons-check' : 'i-heroicons-link'" class="w-3.5 h-3.5" />
        </template>
        {{ copied ? $t('wiki.linkCopied') : $t('wiki.copyLink') }}
      </UButton>
    </div>
  </UCard>
</template>
