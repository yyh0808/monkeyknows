<script setup lang="ts">
const props = withDefaults(defineProps<{
  slotKey?: 'home-mid' | 'compare-mid' | 'compare-bottom' | 'city-mid'
  slotId?: string
  minHeight?: string
  format?: 'auto' | 'fluid' | 'rectangle'
}>(), {
  slotKey: undefined,
  slotId: '',
  minHeight: '250px',
  format: 'auto'
})

const config = useRuntimeConfig()
const pushed = ref(false)

const resolvedSlotId = computed(() => {
  if (props.slotId) return props.slotId
  switch (props.slotKey) {
    case 'home-mid': return config.public.adsenseSlotHomeMid
    case 'compare-mid': return config.public.adsenseSlotCompareMid
    case 'compare-bottom': return config.public.adsenseSlotCompareBottom
    case 'city-mid': return config.public.adsenseSlotCityMid
    default: return ''
  }
})

// Only mount manual ad unit containers when AdSense client ID, enableAds flag, and numeric slot ID are all configured.
// Note: Auto Ads work automatically once NUXT_PUBLIC_GOOGLE_ADSENSE_ID is set, even if manual slots remain off.
const isEnabled = computed(() =>
  Boolean(config.public.enableAds && config.public.googleAdsenseId && resolvedSlotId.value)
)

onMounted(() => {
  if (!isEnabled.value || pushed.value) return
  try {
    const w = window as unknown as { adsbygoogle?: Array<Record<string, unknown>> }
    w.adsbygoogle = w.adsbygoogle || []
    w.adsbygoogle.push({})
    pushed.value = true
  } catch {
    // Ignore adblocker or duplicate push errors gracefully
  }
})
</script>

<template>
  <aside
    v-if="isEnabled"
    class="w-full rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-900/40 flex flex-col items-center justify-center overflow-hidden my-6 px-2 py-2"
    :style="{ minHeight: props.minHeight }"
    aria-label="Advertisement"
  >
    <span class="text-[10px] uppercase tracking-widest text-zinc-400 mb-1 select-none">Advertisement</span>
    <ins
      class="adsbygoogle block w-full"
      :data-ad-client="config.public.googleAdsenseId"
      :data-ad-slot="resolvedSlotId"
      :data-ad-format="props.format"
      data-full-width-responsive="true"
    />
  </aside>
</template>
