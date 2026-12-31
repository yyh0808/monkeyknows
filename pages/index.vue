<script setup lang="ts">
import { CITIES, CITY_PAIRS, getCityBySlug } from '#shared/engine/compare'

const { locale } = useI18n()
const localePath = useLocalePath()
const config = useRuntimeConfig()
const isZh = computed(() => locale.value === 'zh')

useSeoMeta({
  title: () => isZh.value
    ? '全球双城税后实得薪资与搬迁购买力对比 (2026)'
    : 'Global After-Tax Salary & Relocation Purchasing Power Calculator (2026)',
  description: () => isZh.value
    ? '精确计算全球 24 座热门城市的真实个税、社保、房租与生活成本，对比跨城/跨国 Offer 每月真实结余与等效税前年薪。'
    : 'Compare exact after-tax take-home pay, mandatory social security, rent, and monthly disposable savings across 24 global cities using 2026 official tax tables.'
})

useHead(() => ({
  link: [
    {
      rel: 'canonical',
      href: `${config.public.siteUrl}${isZh.value ? '/zh/' : '/'}`
    }
  ],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'CityNetPay',
        url: `${config.public.siteUrl}/`,
        description: 'Deterministic after-tax salary and relocation purchasing power comparison across 24 global cities.'
      })
    },
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'CityNetPay',
        url: `${config.public.siteUrl}/`,
        logo: `${config.public.siteUrl}/icon-512.png`
      })
    }
  ]
}))

const corridorOrder = ['us-domestic', 'na-apac', 'europe-global', 'apac-intra'] as const
const groupedPairs = computed(() =>
  corridorOrder.map(corridor => ({
    corridor,
    pairs: CITY_PAIRS.filter(p => p.corridor === corridor).map(p => ({
      ...p,
      fromCity: getCityBySlug(p.from)!,
      toCity: getCityBySlug(p.to)!
    }))
  }))
)
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-16">
    <!-- Hero -->
    <section class="text-center max-w-3xl mx-auto space-y-4">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
        {{ $t('home.badge') }}
      </div>
      <h1 class="text-3xl sm:text-5xl font-bold tracking-tight text-zinc-900 dark:text-white leading-tight">
        {{ $t('home.title') }}
      </h1>
      <p class="text-base sm:text-lg text-zinc-600 dark:text-zinc-400">
        {{ $t('home.subtitle') }}
      </p>
    </section>

    <!-- Interactive Dual-City Comparator Above the Fold -->
    <section>
      <CompareCityComparator initial-from-slug="san-francisco" initial-to-slug="tokyo" />
    </section>

    <!-- Value Props -->
    <section class="space-y-6">
      <h2 class="text-2xl font-bold text-zinc-900 dark:text-white text-center">
        {{ $t('home.whyTitle') }}
      </h2>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-2">
          <UIcon name="i-heroicons-calculator" class="w-7 h-7 text-emerald-600" />
          <h3 class="font-semibold text-zinc-900 dark:text-white">{{ $t('home.why1Title') }}</h3>
          <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{{ $t('home.why1Desc') }}</p>
        </div>
        <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-2">
          <UIcon name="i-heroicons-adjustments-horizontal" class="w-7 h-7 text-emerald-600" />
          <h3 class="font-semibold text-zinc-900 dark:text-white">{{ $t('home.why2Title') }}</h3>
          <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{{ $t('home.why2Desc') }}</p>
        </div>
        <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-2">
          <UIcon name="i-heroicons-cpu-chip" class="w-7 h-7 text-emerald-600" />
          <h3 class="font-semibold text-zinc-900 dark:text-white">{{ $t('home.why3Title') }}</h3>
          <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{{ $t('home.why3Desc') }}</p>
        </div>
      </div>
    </section>

    <!-- 60 Popular City Pair Corridors -->
    <section class="space-y-8">
      <div>
        <h2 class="text-2xl font-bold text-zinc-900 dark:text-white">{{ $t('home.popularRoutes') }}</h2>
        <p class="text-sm text-zinc-600 dark:text-zinc-400 mt-1">{{ $t('home.popularRoutesDesc') }}</p>
      </div>

      <div class="space-y-8">
        <div v-for="group in groupedPairs" :key="group.corridor" class="space-y-3">
          <h3 class="text-sm font-semibold uppercase tracking-wider text-zinc-500">
            {{ $t(`home.corridors.${group.corridor}`) }}
          </h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            <NuxtLink
              v-for="item in group.pairs"
              :key="`${item.from}-${item.to}`"
              :to="localePath(`/compare/${item.from}-vs-${item.to}`)"
              class="group rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 hover:border-emerald-500 dark:hover:border-emerald-500 transition-colors flex items-center justify-between gap-2"
            >
              <span class="text-sm font-medium text-zinc-800 dark:text-zinc-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate">
                {{ isZh ? `${item.fromCity.nameZh} vs ${item.toCity.nameZh}` : `${item.fromCity.nameEn} vs ${item.toCity.nameEn}` }}
              </span>
              <span class="text-[11px] font-mono text-zinc-400 flex-shrink-0">
                {{ item.fromCity.currency }}/{{ item.toCity.currency }}
              </span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- All 24 Cities Directory -->
    <section id="cities" class="space-y-6">
      <div>
        <h2 class="text-2xl font-bold text-zinc-900 dark:text-white">{{ $t('home.browseCities') }}</h2>
        <p class="text-sm text-zinc-600 dark:text-zinc-400 mt-1">{{ $t('home.browseCitiesDesc') }}</p>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <NuxtLink
          v-for="city in CITIES"
          :key="city.slug"
          :to="localePath(`/city/${city.slug}`)"
          class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 hover:border-emerald-500 transition-colors"
        >
          <div class="font-semibold text-sm text-zinc-900 dark:text-white">
            {{ isZh ? city.nameZh : city.nameEn }}
          </div>
          <div class="text-xs text-zinc-500 mt-0.5">
            {{ isZh ? city.countryNameZh : city.countryNameEn }} · {{ city.currency }}
          </div>
          <div class="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 mt-2">
            COL {{ city.colIndexVsNyc }}
          </div>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
