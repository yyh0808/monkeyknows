<script setup lang="ts">
import {
  CITY_PAIRS,
  buildCitySnapshot,
  DEFAULT_LIFESTYLE,
  formatMoney,
  getCityBySlug
} from '#shared/engine/compare'
import { EXPAT_REGIME_SUPPORTED } from '#shared/tax/registry'
import { buildCitySeo, getCityName, normalizeLocale } from '#shared/i18n/catalog'

const route = useRoute()
const localePath = useLocalePath()
const { locale } = useI18n()
const config = useRuntimeConfig()
const currentLocale = computed(() => normalizeLocale(locale.value))

const city = computed(() => getCityBySlug(String(route.params.slug || '')))

if (!city.value) {
  throw createError({ statusCode: 404, statusMessage: 'City not found' })
}

const grossSalary = ref(city.value.defaultReferenceSalaryLocal)
const expatRegime = ref(city.value.jurisdictionId === 'sg')
const filingStatus = ref<'single' | 'married'>('single')

const expatConfig = computed(() => EXPAT_REGIME_SUPPORTED[city.value!.jurisdictionId])
const localizedCityName = computed(() => getCityName(city.value!, currentLocale.value))
const seo = computed(() => buildCitySeo(city.value!, currentLocale.value))

const snapshot = computed(() =>
  buildCitySnapshot(city.value!, Number(grossSalary.value) || 0, DEFAULT_LIFESTYLE, {
    filingStatus: filingStatus.value,
    expatTaxRegime: expatRegime.value
  })
)

const relatedPairs = computed(() =>
  CITY_PAIRS
    .filter(p => p.from === city.value!.slug || p.to === city.value!.slug)
    .map(p => ({
      ...p,
      fromObj: getCityBySlug(p.from)!,
      toObj: getCityBySlug(p.to)!
    }))
)

const canonicalUrl = computed(() => {
  const prefix = currentLocale.value === 'en' ? '' : `/${currentLocale.value}`
  return `${config.public.siteUrl}${prefix}/city/${city.value!.slug}/`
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
  <div v-if="city" class="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
    <div class="space-y-2">
      <nav class="flex items-center gap-2 text-xs text-zinc-500">
        <NuxtLink :to="localePath('/')" class="hover:text-emerald-600">CityNetPay</NuxtLink>
        <span>/</span>
        <span>{{ localizedCityName }}</span>
      </nav>
      <h1 class="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-white">
        {{ localizedCityName }} · {{ $t('city.taxCalculator') }}
      </h1>
      <p class="text-sm text-zinc-600 dark:text-zinc-400">
        {{ snapshot.tax.sourceName }} · {{ city.dataSourceTag }}
      </p>
    </div>

    <!-- Calculator Card -->
    <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
        <div>
          <label class="block text-xs font-medium text-zinc-500 mb-1.5">
            {{ $t('compare.grossAnnual') }} ({{ city.currency }})
          </label>
          <div class="relative">
            <span class="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-zinc-500">
              {{ city.currencySymbol }}
            </span>
            <input
              v-model.number="grossSalary"
              type="number"
              min="0"
              step="1000"
              class="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-12 pr-4 py-2.5 font-mono text-lg font-semibold text-zinc-900 dark:text-white"
            >
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-4">
          <div class="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-700 p-0.5">
            <button
              type="button"
              class="px-3 py-1.5 text-xs rounded-md font-medium"
              :class="filingStatus === 'single' ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-500'"
              @click="filingStatus = 'single'"
            >
              {{ $t('compare.single') }}
            </button>
            <button
              type="button"
              class="px-3 py-1.5 text-xs rounded-md font-medium"
              :class="filingStatus === 'married' ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-500'"
              @click="filingStatus = 'married'"
            >
              {{ $t('compare.couple') }}
            </button>
          </div>

          <label v-if="expatConfig" class="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
            <input v-model="expatRegime" type="checkbox" class="rounded border-zinc-400 text-emerald-600">
            <span>{{ expatConfig[currentLocale] || expatConfig.en }}</span>
          </label>
        </div>
      </div>

      <!-- KPI Strip -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
        <div>
          <div class="text-xs text-zinc-500">{{ $t('compare.netMonthly') }}</div>
          <div class="text-xl font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {{ formatMoney(snapshot.tax.netMonthly, city.currency) }}
          </div>
          <div class="text-xs text-zinc-400 font-mono">≈ {{ formatMoney(snapshot.netMonthlyUsd, 'USD') }}</div>
        </div>
        <div>
          <div class="text-xs text-zinc-500">{{ $t('compare.effectiveTax') }}</div>
          <div class="text-xl font-mono font-bold text-amber-600 dark:text-amber-400 mt-1">
            {{ (snapshot.tax.effectiveTaxRate * 100).toFixed(1) }}%
          </div>
          <div class="text-xs text-zinc-400 font-mono">{{ $t('compare.marginalTax') }} {{ (snapshot.tax.marginalTaxRate * 100).toFixed(1) }}%</div>
        </div>
        <div>
          <div class="text-xs text-zinc-500">{{ $t('compare.livingCost') }}</div>
          <div class="text-xl font-mono font-bold text-zinc-900 dark:text-white mt-1">
            {{ formatMoney(snapshot.expenses.totalMonthlyLocal, city.currency) }}
          </div>
          <div class="text-xs text-zinc-400 font-mono">{{ $t('compare.housingCenter') }}</div>
        </div>
        <div>
          <div class="text-xs text-zinc-500">{{ $t('compare.monthlySavings') }}</div>
          <div
            class="text-xl font-mono font-bold mt-1"
            :class="snapshot.monthlySavingsUsd >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'"
          >
            {{ formatMoney(snapshot.monthlySavingsUsd, 'USD') }}
          </div>
          <div class="text-xs text-zinc-400 font-mono">{{ (snapshot.savingsRate * 100).toFixed(0) }}%</div>
        </div>
      </div>

      <!-- Tax Line Items -->
      <dl class="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm pt-2">
        <div v-for="item in snapshot.tax.lineItems" :key="item.key" class="py-2.5 flex justify-between">
          <dt class="text-zinc-600 dark:text-zinc-400">
            {{ item.label }}
            <span v-if="item.note" class="text-xs text-zinc-400 ml-1">({{ item.note }})</span>
          </dt>
          <dd class="font-mono text-rose-600 dark:text-rose-400">-{{ formatMoney(item.amount, city.currency) }}</dd>
        </div>
      </dl>
    </div>

    <!-- 5-Tier Take-Home Pay Quick-Reference Table -->
    <CompareSalaryTiersTable :from-city="city" />

    <!-- Reserved CLS-safe AdSlot -->
    <CommonAdSlot slot-key="city-mid" min-height="250px" />

    <!-- Contextual Expat Relocation Offers -->
    <CompareRelocationOffers :from-city="city" />

    <!-- Highlights & Living Costs -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-3">
        <h2 class="font-semibold text-zinc-900 dark:text-white">{{ $t('city.highlights') }}</h2>
        <ul class="space-y-2 text-sm text-zinc-600 dark:text-zinc-400 list-disc pl-5">
          <li v-for="(h, i) in (currentLocale === 'zh' ? city.highlightsZh : city.highlightsEn)" :key="i">{{ h }}</li>
          <li v-for="(w, i) in snapshot.tax.warnings" :key="`w-${i}`" class="text-amber-700 dark:text-amber-300">{{ w }}</li>
        </ul>
      </div>

      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-3">
        <h2 class="font-semibold text-zinc-900 dark:text-white">{{ $t('city.livingCosts') }}</h2>
        <dl class="space-y-2 text-sm">
          <div class="flex justify-between"><dt class="text-zinc-500">{{ $t('city.rent1brCenter') }}</dt><dd class="font-mono">{{ formatMoney(city.monthlyCostsLocal.rent1brCenter, city.currency) }}</dd></div>
          <div class="flex justify-between"><dt class="text-zinc-500">{{ $t('city.rent1brSuburb') }}</dt><dd class="font-mono">{{ formatMoney(city.monthlyCostsLocal.rent1brSuburb, city.currency) }}</dd></div>
          <div class="flex justify-between"><dt class="text-zinc-500">{{ $t('city.rent3brFamily') }}</dt><dd class="font-mono">{{ formatMoney(city.monthlyCostsLocal.rent3brFamily, city.currency) }}</dd></div>
          <div class="flex justify-between"><dt class="text-zinc-500">{{ $t('city.groceriesSingle') }}</dt><dd class="font-mono">{{ formatMoney(city.monthlyCostsLocal.groceriesSingle, city.currency) }}</dd></div>
          <div class="flex justify-between"><dt class="text-zinc-500">{{ $t('compare.diningLife') }}</dt><dd class="font-mono">{{ formatMoney(city.monthlyCostsLocal.diningAndLifestyle, city.currency) }}</dd></div>
          <div class="flex justify-between"><dt class="text-zinc-500">{{ $t('city.transitUtilities') }}</dt><dd class="font-mono">{{ formatMoney(city.monthlyCostsLocal.transitPass + city.monthlyCostsLocal.utilitiesAndInternet, city.currency) }}</dd></div>
        </dl>
      </div>
    </div>

    <!-- Popular Comparisons -->
    <section v-if="relatedPairs.length > 0" class="space-y-4">
      <h2 class="text-xl font-bold text-zinc-900 dark:text-white">
        {{ $t('city.compareFrom', { city: localizedCityName }) }}
      </h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        <NuxtLink
          v-for="item in relatedPairs"
          :key="`${item.from}-${item.to}`"
          :to="localePath(`/compare/${item.from}-vs-${item.to}`)"
          class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 hover:border-emerald-500 transition-colors text-sm font-medium"
        >
          {{ getCityName(item.fromObj, currentLocale) }} vs {{ getCityName(item.toObj, currentLocale) }}
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
