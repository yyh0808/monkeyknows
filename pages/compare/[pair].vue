<script setup lang="ts">
import {
  CITY_PAIRS,
  compareCities,
  getCityBySlug,
  parseCityPairSlug
} from '#shared/engine/compare'
import { buildPairFaqs } from '#shared/engine/verdict'

const route = useRoute()
const localePath = useLocalePath()
const { locale } = useI18n()
const config = useRuntimeConfig()
const isZh = computed(() => locale.value === 'zh')

const pairSlug = computed(() => String(route.params.pair || ''))
const parsed = computed(() => parseCityPairSlug(pairSlug.value))

if (!parsed.value) {
  throw createError({ statusCode: 404, statusMessage: 'City comparison pair not found' })
}

const fromCity = computed(() => parsed.value!.from)
const toCity = computed(() => parsed.value!.to)

// Static baseline calculation for SEO metadata, JSON-LD, and initial FAQ rendering
const baselineResult = computed(() =>
  compareCities({
    fromCitySlug: fromCity.value.slug,
    toCitySlug: toCity.value.slug,
    fromGrossAnnualLocal: fromCity.value.defaultReferenceSalaryLocal,
    toGrossAnnualLocal: toCity.value.defaultReferenceSalaryLocal
  })
)

const faqs = computed(() =>
  buildPairFaqs(baselineResult.value.from, baselineResult.value.to, baselineResult.value.equivalent)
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

const pageTitle = computed(() =>
  isZh.value
    ? `${fromCity.value.nameZh} vs ${toCity.value.nameZh} 税后薪资与生活成本对比 (2026)`
    : `${fromCity.value.nameEn} vs ${toCity.value.nameEn}: After-Tax Salary & Cost of Living (2026)`
)

const pageDesc = computed(() =>
  isZh.value
    ? baselineResult.value.verdictZh
    : baselineResult.value.verdictEn
)

useSeoMeta({
  title: pageTitle,
  description: pageDesc,
  ogTitle: pageTitle,
  ogDescription: pageDesc
})

useHead(() => ({
  link: [
    {
      rel: 'canonical',
      href: `${config.public.siteUrl}${isZh.value ? '/zh' : ''}/compare/${fromCity.value.slug}-vs-${toCity.value.slug}/`
    }
  ],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.value.map(f => ({
          '@type': 'Question',
          name: isZh.value ? f.qZh : f.qEn,
          acceptedAnswer: {
            '@type': 'Answer',
            text: isZh.value ? f.aZh : f.aEn
          }
        }))
      })
    },
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: pageTitle.value,
        url: `${config.public.siteUrl}/compare/${fromCity.value.slug}-vs-${toCity.value.slug}`,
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
          {{ isZh ? fromCity.nameZh : fromCity.nameEn }}
        </NuxtLink>
        <span>vs</span>
        <NuxtLink :to="localePath(`/city/${toCity.slug}`)" class="hover:text-emerald-600">
          {{ isZh ? toCity.nameZh : toCity.nameEn }}
        </NuxtLink>
      </nav>

      <h1 class="text-2xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-white">
        {{
          isZh
            ? `${fromCity.nameZh} vs ${toCity.nameZh}：真实税后薪资与搬迁购买力对比`
            : `${fromCity.nameEn} vs ${toCity.nameEn}: After-Tax Salary & Purchasing Power`
        }}
      </h1>
      <p class="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-3xl">
        {{
          isZh
            ? `基于 2026 官方税档与公开生活成本基准，实时测算${fromCity.nameZh}（${fromCity.currency}）与${toCity.nameZh}（${toCity.currency}）的税后到手、房租开销、每月净结余与等效 Offer 年薪。`
            : `Compare 2026 net take-home pay, mandatory social contributions, housing costs, and break-even equivalent salary between ${fromCity.nameEn} (${fromCity.currency}) and ${toCity.nameEn} (${toCity.currency}).`
        }}
      </p>
    </div>

    <!-- Main Interactive Comparator -->
    <CompareCityComparator
      :initial-from-slug="fromCity.slug"
      :initial-to-slug="toCity.slug"
      :navigate-on-city-change="true"
    />

    <!-- Reserved CLS-safe AdSlot #2 (Phase 2) -->
    <CommonAdSlot slot-id="compare-mid" min-height="250px" />

    <!-- Pair-specific FAQs -->
    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-6">
      <h2 class="text-xl font-bold text-zinc-900 dark:text-white">
        {{ $t('compare.faqTitle') }}
      </h2>
      <div class="divide-y divide-zinc-100 dark:divide-zinc-800">
        <div v-for="(faq, idx) in faqs" :key="idx" class="py-4 first:pt-0 last:pb-0 space-y-1.5">
          <h3 class="font-semibold text-zinc-900 dark:text-white text-base">
            {{ isZh ? faq.qZh : faq.qEn }}
          </h3>
          <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {{ isZh ? faq.aZh : faq.aEn }}
          </p>
        </div>
      </div>
    </section>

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
          {{ isZh ? `${item.fromObj.nameZh} vs ${item.toObj.nameZh}` : `${item.fromObj.nameEn} vs ${item.toObj.nameEn}` }}
        </NuxtLink>
      </div>
    </section>

    <!-- Disclaimer -->
    <p class="text-xs text-zinc-500 leading-relaxed border-t border-zinc-200 dark:border-zinc-800 pt-6">
      {{ baselineResult.disclaimer }}
    </p>
  </div>
</template>
