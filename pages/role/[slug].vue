<script setup lang="ts">
import { formatMoney } from '#shared/engine/compare'
import {
  ROLES,
  buildRoleSeo,
  getRoleBySlug,
  getRoleName,
  rankCitiesForRole,
  type SeniorityLevel
} from '#shared/engine/roles'
import { getCityName, getCountryName, normalizeLocale } from '#shared/i18n/catalog'

const route = useRoute()
const localePath = useLocalePath()
const { locale } = useI18n()
const config = useRuntimeConfig()
const currentLocale = computed(() => normalizeLocale(locale.value))

const role = computed(() => getRoleBySlug(String(route.params.slug || '')))

if (!role.value) {
  throw createError({ statusCode: 404, statusMessage: 'Job role benchmark not found' })
}

const level = ref<SeniorityLevel>('p50')
const levelOptions: Array<{ key: SeniorityLevel; label: string }> = [
  { key: 'p25', label: 'P25 · Junior / Entry' },
  { key: 'p50', label: 'P50 · Mid-Senior Median' },
  { key: 'p75', label: 'P75 · Senior' },
  { key: 'p90', label: 'P90 · Staff / Lead' }
]

const rankedCities = computed(() => rankCitiesForRole(role.value!.slug, level.value))
const topCity = computed(() => rankedCities.value[0]!)
const secondCity = computed(() => rankedCities.value[1]!)
const roleName = computed(() => getRoleName(role.value!, currentLocale.value))
const seo = computed(() => buildRoleSeo(role.value!, currentLocale.value))
const otherRoles = computed(() => ROLES.filter(r => r.slug !== role.value!.slug).slice(0, 8))

const canonicalUrl = computed(() => {
  const prefix = currentLocale.value === 'en' ? '' : `/${currentLocale.value}`
  return `${config.public.siteUrl}${prefix}/role/${role.value!.slug}/`
})

const topPairDossierUrl = computed(() => {
  const f = topCity.value
  const t = secondCity.value
  return `${localePath('/dossier')}?from=${f.city.slug}&to=${t.city.slug}&fromSalary=${f.grossLocal}&toSalary=${t.grossLocal}`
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
        '@type': 'Dataset',
        name: seo.value.title,
        description: seo.value.description,
        url: canonicalUrl.value,
        license: 'https://creativecommons.org/licenses/by/4.0/',
        isAccessibleForFree: true,
        temporalCoverage: '2026',
        creator: { '@type': 'Organization', name: 'CityNetPay', url: 'https://citynetpay.com/' }
      })
    }
  ]
}))
</script>

<template>
  <div v-if="role" class="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
    <!-- Breadcrumb & Header -->
    <header class="space-y-3">
      <nav class="flex items-center gap-2 text-xs text-zinc-500">
        <NuxtLink :to="localePath('/')" class="hover:text-emerald-600">CityNetPay</NuxtLink>
        <span>/</span>
        <NuxtLink :to="localePath('/roles')" class="hover:text-emerald-600">Roles</NuxtLink>
        <span>/</span>
        <span>{{ roleName }}</span>
      </nav>

      <h1 class="text-2xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-white">
        {{ roleName }} · 2026 Global After-Tax Salary &amp; Savings Ranking
      </h1>
      <p class="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-3xl">
        {{ seo.description }}
      </p>
      <p class="text-xs font-mono text-zinc-500">
        Benchmark Source: {{ role.source }} · Single filer, 1BR city-center living cost baseline
      </p>
    </header>

    <!-- Seniority Level Switcher + Offer Dossier CTA -->
    <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div class="flex flex-wrap items-center gap-2">
        <span class="text-xs font-medium text-zinc-500 mr-1">Compensation Percentile:</span>
        <button
          v-for="opt in levelOptions"
          :key="opt.key"
          type="button"
          class="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border"
          :class="level === opt.key
            ? 'bg-emerald-600 text-white border-emerald-600'
            : 'bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-emerald-500'"
          @click="level = opt.key"
        >
          {{ opt.label }}
        </button>
      </div>

      <NuxtLink :to="topPairDossierUrl" class="flex-shrink-0">
        <UButton color="emerald" size="sm" icon="i-heroicons-document-text">
          Negotiate Your {{ roleName }} Offer · PDF Dossier ($9.90 / $19.90)
        </UButton>
      </NuxtLink>
    </div>

    <!-- Full 30-City Ranked Table -->
    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr class="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-500">
              <th class="py-3 px-4 font-medium">Rank</th>
              <th class="py-3 px-4 font-medium">City</th>
              <th class="py-3 px-4 font-medium">Gross ({{ level.toUpperCase() }})</th>
              <th class="py-3 px-4 font-medium">Effective Tax</th>
              <th class="py-3 px-4 font-medium">Net Monthly (USD)</th>
              <th class="py-3 px-4 font-medium">Living Cost (USD)</th>
              <th class="py-3 px-4 font-medium">Monthly Savings</th>
              <th class="py-3 px-4 font-medium">5-Year Savings</th>
              <th class="py-3 px-4 font-medium">Compare</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            <tr
              v-for="row in rankedCities"
              :key="row.city.slug"
              class="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30"
            >
              <td class="py-3 px-4 font-mono font-semibold text-zinc-500">#{{ row.rank }}</td>
              <td class="py-3 px-4 whitespace-nowrap">
                <NuxtLink :to="localePath(`/city/${row.city.slug}`)" class="font-semibold text-zinc-900 dark:text-white hover:text-emerald-600">
                  {{ getCityName(row.city, currentLocale) }}
                </NuxtLink>
                <span class="block text-[11px] text-zinc-500">{{ getCountryName(row.city, currentLocale) }}</span>
              </td>
              <td class="py-3 px-4 font-mono whitespace-nowrap">
                <span class="font-semibold text-zinc-900 dark:text-white">{{ formatMoney(row.grossLocal, row.city.currency) }}</span>
                <span class="block text-[11px] text-zinc-400">≈ {{ formatMoney(row.grossUsd, 'USD') }}</span>
              </td>
              <td class="py-3 px-4 font-mono text-amber-600 dark:text-amber-400">
                {{ (row.effectiveTaxRate * 100).toFixed(1) }}%
              </td>
              <td class="py-3 px-4 font-mono">{{ formatMoney(row.netMonthlyUsd, 'USD') }}</td>
              <td class="py-3 px-4 font-mono text-zinc-500">{{ formatMoney(row.livingMonthlyUsd, 'USD') }}</td>
              <td
                class="py-3 px-4 font-mono font-bold whitespace-nowrap"
                :class="row.monthlySavingsUsd >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'"
              >
                {{ formatMoney(row.monthlySavingsUsd, 'USD') }}/mo
              </td>
              <td class="py-3 px-4 font-mono whitespace-nowrap">{{ formatMoney(row.fiveYearSavingsUsd, 'USD') }}</td>
              <td class="py-3 px-4 whitespace-nowrap">
                <NuxtLink
                  v-if="row.city.slug !== topCity.city.slug"
                  :to="`${localePath(`/compare/${row.city.slug}-vs-${topCity.city.slug}`)}?fromSalary=${row.grossLocal}&toSalary=${topCity.grossLocal}`"
                  class="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  vs {{ getCityName(topCity.city, currentLocale) }} →
                </NuxtLink>
                <span v-else class="text-[11px] font-mono text-emerald-600 font-semibold">Top #1</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- CLS-safe AdSlot -->
    <CommonAdSlot slot-key="compare-mid" min-height="250px" />

    <!-- Contextual Relocation Offers -->
    <CompareRelocationOffers :from-city="secondCity.city" :to-city="topCity.city" />

    <!-- Explore Other High-Paying Roles -->
    <section class="space-y-4">
      <h2 class="text-lg font-bold text-zinc-900 dark:text-white">Explore Other Global Professions (2026)</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <NuxtLink
          v-for="r in otherRoles"
          :key="r.slug"
          :to="localePath(`/role/${r.slug}`)"
          class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 hover:border-emerald-500 transition-colors text-sm font-medium text-zinc-800 dark:text-zinc-200"
        >
          {{ getRoleName(r, currentLocale) }}
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
