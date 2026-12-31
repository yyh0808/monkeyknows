<script setup lang="ts">
import { CITIES, CITY_PAIRS, getCityBySlug } from '#shared/engine/compare'
import { ROLES, getRoleName } from '#shared/engine/roles'
import { RELOCATION_GUIDES } from '#shared/data/guides'
import { getCityName, getCountryName, normalizeLocale } from '#shared/i18n/catalog'

const { locale, t } = useI18n()
const localePath = useLocalePath()
const config = useRuntimeConfig()
const currentLocale = computed(() => normalizeLocale(locale.value))

useSeoMeta({
  title: () => t('home.title'),
  description: () => t('home.subtitle'),
  ogTitle: () => `${t('home.title')} | CityNetPay`,
  ogDescription: () => t('home.subtitle')
})

useHead(() => ({
  link: [
    {
      rel: 'canonical',
      href: `${config.public.siteUrl}${currentLocale.value === 'en' ? '/' : `/${currentLocale.value}/`}`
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
        description: 'Deterministic after-tax salary and relocation purchasing power comparison across 30 global cities.'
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

    <!-- Reserved CLS-safe AdSlot -->
    <CommonAdSlot slot-key="home-mid" min-height="250px" />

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

    <!-- 100 Popular City Pair Corridors -->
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
                {{ getCityName(item.fromCity, currentLocale) }} vs {{ getCityName(item.toCity, currentLocale) }}
              </span>
              <span class="text-[11px] font-mono text-zinc-400 flex-shrink-0">
                {{ item.fromCity.currency }}/{{ item.toCity.currency }}
              </span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- 2026 Salaries by Job Role (20 Professions x 30 Cities) -->
    <section class="space-y-5">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="text-2xl font-bold text-zinc-900 dark:text-white">2026 Salaries by Job Role (30 Global Cities)</h2>
          <p class="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Compare P25, median, P75, and P90 after-tax savings across 20 high-demand professions.
          </p>
        </div>
        <NuxtLink :to="localePath('/roles')" class="text-sm font-medium text-emerald-600 hover:underline">
          View all 20 roles →
        </NuxtLink>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        <NuxtLink
          v-for="role in ROLES.slice(0, 10)"
          :key="role.slug"
          :to="localePath(`/role/${role.slug}`)"
          class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-3 hover:border-emerald-500 transition-colors"
        >
          <div class="text-[10px] font-mono uppercase text-zinc-400">{{ role.category }}</div>
          <div class="font-semibold text-xs sm:text-sm text-zinc-900 dark:text-white mt-0.5 leading-snug">
            {{ getRoleName(role, currentLocale) }}
          </div>
        </NuxtLink>
      </div>
    </section>

    <!-- 2026 Data-Driven Relocation & Tax Playbooks -->
    <section class="space-y-5">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="text-2xl font-bold text-zinc-900 dark:text-white">2026 Relocation &amp; Tax Guides</h2>
          <p class="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Deep data breakdowns of tax traps, expat regimes, and 30-city real net savings rankings.
          </p>
        </div>
        <NuxtLink :to="localePath('/guides')" class="text-sm font-medium text-emerald-600 hover:underline">
          View all guides →
        </NuxtLink>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <NuxtLink
          v-for="guide in RELOCATION_GUIDES"
          :key="guide.slug"
          :to="localePath(`/guides/${guide.slug}`)"
          class="group rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 hover:border-emerald-500 transition-colors flex flex-col justify-between gap-3"
        >
          <div class="space-y-2">
            <span class="inline-block text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              {{ guide.category }} · {{ guide.readingMinutes }}m
            </span>
            <h3 class="font-semibold text-sm sm:text-base text-zinc-900 dark:text-white group-hover:text-emerald-600 leading-snug">
              {{ guide.titles[currentLocale] }}
            </h3>
            <p class="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-3 leading-relaxed">
              {{ guide.executiveSummary[currentLocale] }}
            </p>
          </div>
          <span class="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Read data report →</span>
        </NuxtLink>
      </div>
    </section>

    <!-- All 30 Cities Directory -->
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
            {{ getCityName(city, currentLocale) }}
          </div>
          <div class="text-xs text-zinc-500 mt-0.5">
            {{ getCountryName(city, currentLocale) }} · {{ city.currency }}
          </div>
          <div class="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 mt-2">
            COL {{ city.colIndexVsNyc }}
          </div>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
