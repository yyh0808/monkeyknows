<script setup lang="ts">
/**
 * Cloudflare Turnstile Captcha Component
 * 
 * This component renders the Turnstile widget and handles verification.
 * In development mode without a site key, it shows a bypass message.
 */

interface TurnstileInstance {
  reset: () => void
  remove: () => void
  render: (container: string | HTMLElement, options: any) => string
}

declare global {
  interface Window {
    turnstile?: TurnstileInstance
    onTurnstileLoad?: () => void
  }
}

const props = defineProps<{
  modelValue?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'success': [token: string]
  'fail': []
}>()

const config = useRuntimeConfig()
const colorMode = useColorMode()
const widgetId = ref<string | null>(null)
const containerRef = ref<HTMLDivElement | null>(null)
const scriptLoaded = ref(false)
const verified = ref(false)
const isDev = process.env.NODE_ENV !== 'production'

// Check if site key is configured
const siteKey = computed(() => config.public.turnstileSiteKey)
const isConfigured = computed(() => !!siteKey.value)

// In dev mode without site key, auto-verify
const devBypass = computed(() => isDev && !isConfigured.value)

// Auto-verify in dev bypass mode
watch(devBypass, (bypass) => {
  if (bypass) {
    verified.value = true
    emit('update:modelValue', true)
    emit('success', 'dev-bypass-token')
  }
}, { immediate: true })

// Load Turnstile script
const loadTurnstileScript = () => {
  if (scriptLoaded.value || devBypass.value) return

  return new Promise<void>((resolve, reject) => {
    // Check if script already exists
    if (window.turnstile) {
      scriptLoaded.value = true
      resolve()
      return
    }

    // Create script element
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.defer = true

    script.onload = () => {
      scriptLoaded.value = true
      resolve()
    }

    script.onerror = () => {
      console.error('[Turnstile] Failed to load script')
      reject(new Error('Failed to load Turnstile script'))
    }

    document.head.appendChild(script)
  })
}

// Render widget
const renderWidget = () => {
  if (!containerRef.value || !window.turnstile || widgetId.value || devBypass.value) {
    return
  }

  try {
    widgetId.value = window.turnstile.render(containerRef.value, {
      sitekey: siteKey.value,
      theme: colorMode.value === 'dark' ? 'dark' : 'light',
      callback: (token: string) => {
        verified.value = true
        emit('update:modelValue', true)
        emit('success', token)
      },
      'error-callback': () => {
        verified.value = false
        emit('update:modelValue', false)
        emit('fail')
      },
      'expired-callback': () => {
        verified.value = false
        emit('update:modelValue', false)
        emit('fail')
      },
    })
  } catch (error) {
    console.error('[Turnstile] Failed to render widget:', error)
  }
}

// Reset widget
const reset = () => {
  if (devBypass.value) {
    verified.value = true
    emit('update:modelValue', true)
    emit('success', 'dev-bypass-token')
    return
  }

  if (window.turnstile && widgetId.value) {
    window.turnstile.reset(widgetId.value)
    verified.value = false
    emit('update:modelValue', false)
  }
}

// Expose reset method
defineExpose({ reset })

// Initialize on mount
onMounted(async () => {
  if (devBypass.value) return

  try {
    await loadTurnstileScript()
    // Wait a bit for the script to fully initialize
    setTimeout(renderWidget, 100)
  } catch (error) {
    console.error('[Turnstile] Initialization failed:', error)
  }
})

// Re-render on theme change
watch(() => colorMode.value, () => {
  if (devBypass.value) return
  
  // Remove old widget and render new one with updated theme
  if (window.turnstile && widgetId.value) {
    window.turnstile.remove(widgetId.value)
    widgetId.value = null
    setTimeout(renderWidget, 100)
  }
})

// Cleanup on unmount
onUnmounted(() => {
  if (window.turnstile && widgetId.value) {
    window.turnstile.remove(widgetId.value)
  }
})
</script>

<template>
  <div class="turnstile-container">
    <!-- Development bypass message -->
    <div v-if="devBypass" class="dev-bypass-message">
      <UAlert
        color="blue"
        variant="soft"
        title="Development Mode"
        description="Turnstile verification is bypassed. Configure NUXT_PUBLIC_TURNSTILE_SITE_KEY to enable."
        icon="i-heroicons-information-circle"
      />
    </div>

    <!-- Turnstile widget container -->
    <div v-else ref="containerRef" class="cf-turnstile"></div>

    <!-- Loading state -->
    <div v-if="!devBypass && !scriptLoaded" class="loading-state">
      <UIcon name="i-heroicons-arrow-path" class="animate-spin" />
      <span class="text-sm text-gray-500">Loading verification...</span>
    </div>
  </div>
</template>

<style scoped>
.turnstile-container {
  min-height: 65px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.dev-bypass-message {
  width: 100%;
}

.loading-state {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #6b7280;
}

.cf-turnstile {
  display: flex;
  justify-content: center;
}
</style>
