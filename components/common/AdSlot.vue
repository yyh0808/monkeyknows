<script setup lang="ts">
const props = withDefaults(defineProps<{
  slotId?: string
  minHeight?: string
}>(), {
  slotId: 'default',
  minHeight: '250px'
})

const config = useRuntimeConfig()
const isEnabled = computed(() => Boolean(config.public.enableAds && config.public.googleAdsenseId))
</script>

<template>
  <!-- Reserved CLS-safe ad container: renders only when Phase 2 AdSense is explicitly enabled -->
  <div
    v-if="isEnabled"
    class="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex items-center justify-center overflow-hidden my-6"
    :style="{ minHeight: props.minHeight }"
    aria-label="Advertisement"
  >
    <ins
      class="adsbygoogle block w-full"
      :data-ad-client="config.public.googleAdsenseId"
      :data-ad-slot="props.slotId"
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  </div>
</template>
