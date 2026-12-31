<script setup lang="ts">
import {
  CITY_PAIRS,
  compareCities,
  getCityBySlug,
  parseCityPairSlug
} from '#shared/engine/compare'
import {
  buildCompareSeo,
  buildLocalizedPairFaqs,
  getCityName,
  normalizeLocale
} from '#shared/i18n/catalog'

const route = useRoute()
const localePath = useLocalePath()
const { locale } = useI18n()
const config = useRuntimeConfig()
const currentLocale = computed(() => normalizeLocale(locale.value))

const pairSlug = computed(() => String(route.params.pair || ''))
const parsed = computed(() => parseCityPairSlug(pairSlug.value))

if (!parsed.value) {
  throw createError({ statusCode: 404, statusMessage: 'City comparison pair not found' })
}

const fromCity = computed(() => parsed.value!.from)
const toCity = computed(() => parsed.value!.to)

const baselineResult = computed(() =>
  compareCities({
    fromCitySlug: fromCity.value.slug,
    toCitySlug: toCity.value.slug,
    fromGrossAnnualLocal: fromCity.value.defaultReferenceSalaryLocal,
    toGrossAnnualLocal: toCity.value.defaultReferenceSalaryLocal
  })
)

const seo = computed(() => buildCompareSeo(fromCity.value, toCity.value, baselineResult.value, currentLocale.value))
const faqs = computed(() =>
  buildLocalizedPairFaqs(
    baselineResult.value.from,
    baselineResult.value.to,
    baselineResult.value.equivalent,
    currentLocale.value
  )
)

const relatedPairs = computed(() =>
  CITY_PAIRS
    .filter(p =>
      (p.from === fromCity.value.slug || p.to === fromCity.value.slug || p.from === toCity.value.slug || p.to === toCity.value.slug)
      && !(p.from === fromCity.value.slug && p.to === toCity.value.slug)
    )
    .slice(0, 8)
    .map(p => ({
      ...p,
      fromObj: getCityBySlug(p.from)!,
      toObj: getCityBySlug(p.to)!
    }))
)

const canonicalUrl = computed(() => {
  const prefix = currentLocale.value === 'en' ? '' : `/${currentLocale.value}`
  return `${config.public.siteUrl}${prefix}/compare/${fromCity.value.slug}-vs-${toCity.value.slug}/`
})

useSeoMeta({
  title: () => seo.value.title,
  description: () => seo.value.description,
  ogTitle: () => `${seo.value.title} | CityNetPay`,
  ogDescription: () => seo.value.description
})

useHead(() => ({
  link: [{ rel: 'canonical', href: canonicalUrl.value }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.value.map(f => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      })
    },
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: seo.value.title,
        url: canonicalUrl.value,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
      })
    }
  ]
}))
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-12">
    <!-- Breadcrumb & Header -->
    <div class="space-y-3">
      <nav class="flex items-center gap-2 text-xs text-zinc-500">
        <NuxtLink :to="localePath('/')" class="hover:text-emerald-600">CityNetPay</NuxtLink>
        <span>/</span>
        <NuxtLink :to="localePath(`/city/${fromCity.slug}`)" class="hover:text-emerald-600">
          {{ getCityName(fromCity, currentLocale) }}
        </NuxtLink>
        <span>vs</span>
        <NuxtLink :to="localePath(`/city/${toCity.slug}`)" class="hover:text-emerald-600">
          {{ getCityName(toCity, currentLocale) }}
        </NuxtLink>
      </nav>

      <h1 class="text-2xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-white">
        {{ seo.h1 }}
      </h1>
      <p class="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-3xl">
        {{ seo.subtitle }}
      </p>
    </div>

    <!-- Main Interactive Comparator -->
    <CompareCityComparator
      :initial-from-slug="fromCity.slug"
      :initial-to-slug="toCity.slug"
      :navigate-on-city-change="true"
    />

    <!-- AdSense-Friendly 5-Tier Salary Quick-Reference Table -->
    <CompareSalaryTiersTable :from-city="fromCity" :to-city="toCity" />

    <!-- Reserved CLS-safe AdSlot (Middle) -->
    <CommonAdSlot slot-key="compare-mid" min-height="250px" />

    <!-- Contextual Cross-Border Relocation Affiliate Offers -->
    <CompareRelocationOffers :from-city="fromCity" :to-city="toCity" />

    <!-- Localized Pair-specific FAQs -->
    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-6">
      <h2 class="text-xl font-bold text-zinc-900 dark:text-white">
        {{ $t('compare.faqTitle') }}
      </h2>
      <div class="divide-y divide-zinc-100 dark:divide-zinc-800">
        <div v-for="(faq, idx) in faqs" :key="idx" class="py-4 first:pt-0 last:pb-0 space-y-1.5">
          <h3 class="font-semibold text-zinc-900 dark:text-white text-base">
            {{ faq.q }}
          </h3>
          <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {{ faq.a }}
          </p>
        </div>
      </div>
    </section>

    <!-- Reserved CLS-safe AdSlot (Bottom) -->
    <CommonAdSlot slot-key="compare-bottom" min-height="250px" />

    <!-- Related Internal Links -->
    <section v-if="relatedPairs.length > 0" class="space-y-4">
      <h2 class="text-lg font-bold text-zinc-900 dark:text-white">
        {{ $t('compare.relatedTitle') }}
      </h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <NuxtLink
          v-for="item in relatedPairs"
          :key="`${item.from}-${item.to}`"
          :to="localePath(`/compare/${item.from}-vs-${item.to}`)"
          class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 hover:border-emerald-500 transition-colors text-sm font-medium text-zinc-800 dark:text-zinc-200"
        >
          {{ getCityName(item.fromObj, currentLocale) }} vs {{ getCityName(item.toObj, currentLocale) }}
        </NuxtLink>
      </div>
    </section>

    <!-- Disclaimer -->
    <p class="text-xs text-zinc-500 leading-relaxed border-t border-zinc-200 dark:border-zinc-800 pt-6">
      {{ baselineResult.disclaimer }}
    </p>
  </div>
</template>
