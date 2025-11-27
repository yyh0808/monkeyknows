<script setup lang="ts">
/**
 * SliderCaptcha - Slide verification component
 *
 * Usage:
 * <SliderCaptcha v-model="verified" @success="onSuccess" @fail="onFail" />
 */

const props = defineProps<{
  modelValue?: boolean
  disabled?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'success', token: string): void
  (e: 'fail'): void
  (e: 'reset'): void
}>()

// State
const sliderRef = ref<HTMLElement | null>(null)
const trackRef = ref<HTMLElement | null>(null)
const isDragging = ref(false)
const sliderX = ref(0)
const startX = ref(0)
const trackWidth = ref(0)
const verified = ref(false)
const status = ref<'idle' | 'dragging' | 'success' | 'fail'>('idle')

// Puzzle state
const puzzleX = ref(0)
const puzzleY = ref(0)
const tolerance = 5 // Pixel tolerance for matching

// Generate random puzzle position
const generatePuzzle = () => {
  // Random position between 30% and 80% of track width
  puzzleX.value = Math.floor(Math.random() * 50) + 30
  puzzleY.value = Math.floor(Math.random() * 20) + 10
}

// Initialize on mount
onMounted(() => {
  generatePuzzle()
  if (trackRef.value) {
    trackWidth.value = trackRef.value.offsetWidth - 44 // Subtract slider width
  }
})

// Handle resize
const updateTrackWidth = () => {
  if (trackRef.value) {
    trackWidth.value = trackRef.value.offsetWidth - 44
  }
}

// Mouse/Touch event handlers
const handleStart = (e: MouseEvent | TouchEvent) => {
  if (props.disabled || verified.value) return

  isDragging.value = true
  status.value = 'dragging'

  const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
  startX.value = clientX - sliderX.value
}

const handleMove = (e: MouseEvent | TouchEvent) => {
  if (!isDragging.value || props.disabled) return

  const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
  let newX = clientX - startX.value

  // Clamp value
  newX = Math.max(0, Math.min(newX, trackWidth.value))
  sliderX.value = newX
}

const handleEnd = () => {
  if (!isDragging.value) return
  isDragging.value = false

  // Calculate if puzzle matches
  const targetX = (puzzleX.value / 100) * trackWidth.value
  const diff = Math.abs(sliderX.value - targetX)

  if (diff <= tolerance) {
    // Success
    status.value = 'success'
    verified.value = true
    emit('update:modelValue', true)

    // Generate verification token (simple hash for demo)
    const token = generateToken()
    emit('success', token)
  } else {
    // Fail - reset
    status.value = 'fail'
    emit('fail')

    setTimeout(() => {
      reset()
    }, 500)
  }
}

// Generate a simple verification token
const generateToken = () => {
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2)
  return btoa(`${timestamp}:${random}:${puzzleX.value}`)
}

// Reset the captcha
const reset = () => {
  sliderX.value = 0
  verified.value = false
  status.value = 'idle'
  generatePuzzle()
  emit('update:modelValue', false)
  emit('reset')
}

// Expose reset method
defineExpose({ reset })

// Watch for resize
if (typeof window !== 'undefined') {
  window.addEventListener('resize', updateTrackWidth)
  onUnmounted(() => {
    window.removeEventListener('resize', updateTrackWidth)
  })
}

// Status text
const statusText = computed(() => {
  switch (status.value) {
    case 'idle': return 'Slide to verify'
    case 'dragging': return 'Keep sliding...'
    case 'success': return 'Verified!'
    case 'fail': return 'Try again'
    default: return 'Slide to verify'
  }
})

// Status color
const statusColor = computed(() => {
  switch (status.value) {
    case 'success': return 'bg-green-500'
    case 'fail': return 'bg-red-500'
    default: return 'bg-primary-500'
  }
})
</script>

<template>
  <div class="slider-captcha select-none" :class="{ 'opacity-50 cursor-not-allowed': disabled }">
    <!-- Puzzle Area -->
    <div class="puzzle-area relative mb-3 h-24 bg-gray-200 dark:bg-gray-700 rounded-lg overflow-hidden">
      <!-- Background pattern -->
      <div class="absolute inset-0 bg-gradient-to-br from-primary-100 to-primary-200 dark:from-primary-900 dark:to-primary-800">
        <div class="absolute inset-0" style="background-image: url('data:image/svg+xml,%3Csvg width=\'40\' height=\'40\' viewBox=\'0 0 40 40\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'%239C92AC\' fill-opacity=\'0.1\'%3E%3Cpath d=\'M0 0h20v20H0V0zm20 20h20v20H20V20z\'/%3E%3C/g%3E%3C/svg%3E')"></div>
      </div>

      <!-- Target puzzle piece (where slider should end) -->
      <div
        class="puzzle-target absolute w-10 h-10 border-2 border-dashed border-white/50 rounded transition-all"
        :style="{ left: `${puzzleX}%`, top: `${puzzleY}%`, transform: 'translate(-50%, 0)' }"
      >
        <div class="w-full h-full bg-white/20 rounded"></div>
      </div>

      <!-- Moving puzzle piece -->
      <div
        class="puzzle-piece absolute w-10 h-10 rounded shadow-lg transition-colors"
        :class="[statusColor]"
        :style="{
          left: `${(sliderX / trackWidth) * 100}%`,
          top: `${puzzleY}%`,
          transform: 'translate(-50%, 0)'
        }"
      >
        <UIcon name="i-heroicons-puzzle-piece" class="w-full h-full p-2 text-white" />
      </div>

      <!-- Success overlay -->
      <Transition name="fade">
        <div v-if="status === 'success'" class="absolute inset-0 bg-green-500/20 flex items-center justify-center">
          <UIcon name="i-heroicons-check-circle" class="w-12 h-12 text-green-500" />
        </div>
      </Transition>
    </div>

    <!-- Slider Track -->
    <div
      ref="trackRef"
      class="slider-track relative h-11 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden cursor-pointer"
      @mousemove="handleMove"
      @mouseup="handleEnd"
      @mouseleave="handleEnd"
      @touchmove.prevent="handleMove"
      @touchend="handleEnd"
    >
      <!-- Progress fill -->
      <div
        class="absolute inset-y-0 left-0 transition-colors rounded-full"
        :class="[status === 'success' ? 'bg-green-500/30' : status === 'fail' ? 'bg-red-500/30' : 'bg-primary-500/30']"
        :style="{ width: `${sliderX + 42}px` }"
      ></div>

      <!-- Status text -->
      <div class="absolute inset-0 flex items-center justify-center text-sm text-gray-500 dark:text-gray-400 pointer-events-none">
        <span v-if="status !== 'success'">{{ statusText }}</span>
      </div>

      <!-- Slider handle -->
      <div
        ref="sliderRef"
        class="slider-handle absolute top-0.5 left-0.5 w-10 h-10 rounded-full shadow-md cursor-grab active:cursor-grabbing flex items-center justify-center transition-colors"
        :class="[
          status === 'success' ? 'bg-green-500' : status === 'fail' ? 'bg-red-500' : 'bg-white dark:bg-gray-600',
          isDragging ? 'scale-105' : ''
        ]"
        :style="{ transform: `translateX(${sliderX}px)` }"
        @mousedown.prevent="handleStart"
        @touchstart.prevent="handleStart"
      >
        <UIcon
          :name="status === 'success' ? 'i-heroicons-check' : status === 'fail' ? 'i-heroicons-x-mark' : 'i-heroicons-arrows-right-left'"
          class="w-5 h-5"
          :class="[status === 'success' || status === 'fail' ? 'text-white' : 'text-gray-600 dark:text-gray-300']"
        />
      </div>
    </div>

    <!-- Refresh button -->
    <div v-if="status === 'success'" class="mt-2 text-center">
      <button
        type="button"
        class="text-sm text-primary-500 hover:text-primary-600 dark:hover:text-primary-400"
        @click="reset"
      >
        Reset verification
      </button>
    </div>
  </div>
</template>

<style scoped>
.slider-captcha {
  @apply w-full max-w-sm;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
