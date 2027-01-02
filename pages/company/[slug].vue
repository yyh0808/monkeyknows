<script setup lang="ts">
import { formatMoney, getCityBySlug } from '#shared/engine/compare'
import {
  COMPANIES,
  COMPANY_DATASET_META,
  getCompanyBandSalary,
  getCompanyBySlug,
  simulateCompanyAcrossUsHubs,
  type SalaryBandKey
} from '#shared/engine/companies'

const route = useRoute()
const config = useRuntimeConfig()

const company = computed(() => getCompanyBySlug(String(route.params.slug || '')))

if (!company.value) {
  throw createError({ statusCode: 404, statusMessage: 'Company salary profile not found' })
}

const band = ref<SalaryBandKey>('median')
const userOfferUsd = ref<number>(Math.round((company.value.medianUsd * 0.92) / 1000) * 1000)
const hubRows = computed(() => simulateCompanyAcrossUsHubs(company.value!, band.value))
const selectedGross = computed(() => getCompanyBandSalary(company.value!, band.value))
const primaryCity = computed(() => getCityBySlug(company.value!.primaryCitySlug) || hubRows.value[0]!.city)
const bestTransferHub = computed(() => hubRows.value[0]!)

// Official DOL Offer Grader (high-intent conversion funnel into $9.90 / $19.90 Counter-Offer PDF Dossier)
const offerGrade = computed(() => {
  const offer = Number(userOfferUsd.value) || 0
  const { p25Usd, medianUsd, p75Usd } = company.value!
  const diffVsMedian = offer - medianUsd
  const diffPct = medianUsd > 0 ? (diffVsMedian / medianUsd) * 100 : 0
  if (offer < p25Usd) {
    return {
      tier: 'Below P25 (Underpaid)',
      colorClass: 'text-rose-600 dark:text-rose-400',
      summary: `Your ${formatMoney(offer, 'USD')} base is ${formatMoney(Math.abs(diffVsMedian), 'USD')}/yr (${Math.abs(diffPct).toFixed(1)}%) below ${company.value!.name}'s official DOL median (${formatMoney(medianUsd, 'USD')})—worth ${formatMoney(Math.abs(diffVsMedian) * 5, 'USD')} over 5 years. Strong counter-offer leverage!`,
      recommendedAsk: p75Usd
    }
  }
  if (offer < medianUsd) {
    return {
      tier: 'Below Official Median',
      colorClass: 'text-amber-600 dark:text-amber-400',
      summary: `Your ${formatMoney(offer, 'USD')} base sits ${formatMoney(Math.abs(diffVsMedian), 'USD')}/yr (${Math.abs(diffPct).toFixed(1)}%) under ${company.value!.name}'s official DOL median (${formatMoney(medianUsd, 'USD')}). Ask for at least ${formatMoney(medianUsd, 'USD')}–${formatMoney(p75Usd, 'USD')}.`,
      recommendedAsk: Math.round(((medianUsd + p75Usd) / 2) / 1000) * 1000
    }
  }
  if (offer < p75Usd) {
    return {
      tier: 'Competitive (P50–P75)',
      colorClass: 'text-emerald-600 dark:text-emerald-400',
      summary: `Your ${formatMoney(offer, 'USD')} base beats ${company.value!.name}'s official median by +${formatMoney(diffVsMedian, 'USD')}/yr. Target ${formatMoney(p75Usd, 'USD')} (P75) or optimize your office hub for lower state taxes.`,
      recommendedAsk: p75Usd
    }
  }
  return {
    tier: 'Top Quartile (P75+)',
    colorClass: 'text-emerald-600 dark:text-emerald-400',
    summary: `Strong offer: ${formatMoney(offer, 'USD')} places you in the top 25% of ${company.value!.name}'s certified DOL base filings (+${formatMoney(diffVsMedian, 'USD')}/yr above median). Now optimize tax & relocation savings across US hubs.`,
    recommendedAsk: offer
  }
})

const relatedCompanies = computed(() => {
  const idx = COMPANIES.findIndex(c => c.slug === company.value!.slug)
  const start = Math.max(0, idx - 4)
  return COMPANIES.slice(start, start + 10).filter(c => c.slug !== company.value!.slug).slice(0, 8)
})

const canonicalUrl = computed(() => `${config.public.siteUrl}/company/${company.value!.slug}/`)

const dossierUrl = computed(() => {
  const fromSlug = primaryCity.value.slug
  const toSlug = bestTransferHub.value.city.slug === fromSlug ? 'austin' : bestTransferHub.value.city.slug
  const ask = Number(userOfferUsd.value) || selectedGross.value
  return `/dossier/?from=${fromSlug}&to=${toSlug}&fromSalary=${ask}&toSalary=${offerGrade.value.recommendedAsk}`
})

const pageTitle = computed(() =>
  `${company.value!.name} H-1B Salary After Tax (2026): ${formatMoney(company.value!.medianUsd, 'USD')} Base Across 8 US Hubs`
)
const pageDesc = computed(() =>
  `Official US DOL FY2024–2026 H-1B base salary data for ${company.value!.name} (${company.value!.lcaTotal.toLocaleString('en-US')} certified filings, median ${formatMoney(company.value!.medianUsd, 'USD')} for ${company.value!.topRole}). Compare exact 2026 take-home pay and 5-year net savings across SF, NYC, Seattle, Austin, and Miami.`
)

useSeoMeta({
  title: () => pageTitle.value,
  description: () => pageDesc.value,
  ogTitle: () => `${pageTitle.value} | CityNetPay`,
  ogDescription: () => pageDesc.value
})

useHead(() => ({
  link: [{ rel: 'canonical', href: canonicalUrl.value }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Dataset',
        name: pageTitle.value,
        description: pageDesc.value,
        url: canonicalUrl.value,
        license: 'https://creativecommons.org/licenses/by/4.0/',
        isAccessibleForFree: true,
        temporalCoverage: '2024/2026',
        spatialCoverage: 'United States',
        creator: { '@type': 'Organization', name: 'CityNetPay', url: 'https://citynetpay.com/' }
      })
    }
  ]
}))
</script>

<template>
  <div v-if="company" class="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
    <!-- Breadcrumb & Header -->
    <header class="space-y-3">
      <nav class="flex items-center gap-2 text-xs text-zinc-500">
        <NuxtLink to="/" class="hover:text-emerald-600">CityNetPay</NuxtLink>
        <span>/</span>
        <NuxtLink to="/companies/" class="hover:text-emerald-600">Companies (H-1B)</NuxtLink>
        <span>/</span>
        <span>{{ company.name }}</span>
      </nav>

      <h1 class="text-2xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-white">
        {{ company.name }} · Official H-1B Base Salaries &amp; 2026 After-Tax Take-Home
      </h1>
      <p class="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-3xl">
        Based on <strong>{{ company.lcaTotal.toLocaleString('en-US') }}</strong> US DOL certified LCA filings ({{ COMPANY_DATASET_META.fiscalYears }}) and <strong>{{ company.permTotal.toLocaleString('en-US') }}</strong> PERM green-card certifications. Primary filing role: <strong>{{ company.topRole }}</strong> ({{ company.topRoleFilings.toLocaleString('en-US') }} filings).
      </p>
    </header>

    <!-- Official Filing KPI Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
        <div class="text-xs text-zinc-500">Official Median Base</div>
        <div class="text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1">
          {{ formatMoney(company.medianUsd, 'USD') }}
        </div>
        <div class="text-[11px] text-zinc-400 mt-1">Base salary only (excl. RSU/bonus)</div>
      </div>

      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
        <div class="text-xs text-zinc-500">Official P25 – P75 Band</div>
        <div class="text-xl font-mono font-bold text-zinc-900 dark:text-white mt-1">
          {{ formatMoney(company.p25Usd, 'USD') }} – {{ formatMoney(company.p75Usd, 'USD') }}
        </div>
        <div class="text-[11px] text-zinc-400 mt-1">{{ company.distinctTitles.toLocaleString('en-US') }} distinct titles</div>
      </div>

      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
        <div class="text-xs text-zinc-500">Certified LCAs (FY24 / 25 / 26)</div>
        <div class="text-2xl font-mono font-bold text-zinc-900 dark:text-white mt-1">
          {{ company.lcaTotal.toLocaleString('en-US') }}
        </div>
        <div class="text-[11px] font-mono text-zinc-400 mt-1">
          {{ company.lcaFy2024.toLocaleString('en-US') }} / {{ company.lcaFy2025.toLocaleString('en-US') }} / {{ company.lcaFy2026.toLocaleString('en-US') }}
        </div>
      </div>

      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
        <div class="text-xs text-zinc-500">Top Net-Savings US Hub</div>
        <div class="text-xl font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1">
          {{ bestTransferHub.city.nameEn }}
        </div>
        <div class="text-[11px] font-mono text-zinc-500 mt-1">
          {{ formatMoney(bestTransferHub.monthlySavingsUsd, 'USD') }}/mo net savings
        </div>
      </div>
    </div>

    <!-- Interactive Official DOL Offer Grader (High-Conversion Counter-Offer Funnel) -->
    <section class="rounded-2xl border-2 border-emerald-500/40 bg-gradient-to-br from-emerald-50/60 via-white to-teal-50/30 dark:from-emerald-950/30 dark:via-zinc-900 dark:to-zinc-950 p-5 sm:p-6 space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="text-xs font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-semibold">
            Free Official DOL Offer Grader
          </div>
          <h2 class="text-lg sm:text-xl font-bold text-zinc-900 dark:text-white">
            Holding a {{ company.name }} Offer? Check If You Are Underpaid
          </h2>
        </div>

        <div class="flex items-center gap-2">
          <label class="text-xs text-zinc-500 whitespace-nowrap">Your Base Offer (USD):</label>
          <input
            v-model.number="userOfferUsd"
            type="number"
            min="0"
            step="5000"
            class="w-36 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 font-mono text-sm font-bold text-zinc-900 dark:text-white"
          >
        </div>
      </div>

      <div class="rounded-xl bg-white/90 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="text-sm font-bold" :class="offerGrade.colorClass">
            Grade: {{ offerGrade.tier }}
          </div>
          <p class="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {{ offerGrade.summary }}
          </p>
        </div>
        <NuxtLink :to="dossierUrl" class="flex-shrink-0">
          <UButton color="emerald" size="sm" icon="i-heroicons-document-text">
            Negotiate {{ formatMoney(offerGrade.recommendedAsk, 'USD') }} · PDF Dossier ($9.90 / $19.90)
          </UButton>
        </NuxtLink>
      </div>
    </section>

    <!-- Band Selector + Negotiation Dossier CTA -->
    <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div class="flex flex-wrap items-center gap-2">
        <span class="text-xs font-medium text-zinc-500 mr-1">Simulate {{ company.name }} Base Salary:</span>
        <button
          v-for="opt in ([
            { k: 'p25', label: `P25 (${formatMoney(company.p25Usd, 'USD')})` },
            { k: 'median', label: `Median (${formatMoney(company.medianUsd, 'USD')})` },
            { k: 'p75', label: `P75 (${formatMoney(company.p75Usd, 'USD')})` }
          ] as const)"
          :key="opt.k"
          type="button"
          class="px-3 py-1.5 rounded-lg text-xs font-mono font-medium border transition-colors"
          :class="band === opt.k
            ? 'bg-emerald-600 text-white border-emerald-600'
            : 'bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-emerald-500'"
          @click="band = opt.k"
        >
          {{ opt.label }}
        </button>
      </div>

      <NuxtLink :to="dossierUrl" class="flex-shrink-0">
        <UButton color="emerald" size="sm" icon="i-heroicons-document-text">
          Export {{ company.name }} Offer &amp; Transfer PDF Dossier ($9.90 / $19.90)
        </UButton>
      </NuxtLink>
    </div>

    <!-- 8-Hub US Office After-Tax & Internal Transfer Matrix -->
    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
      <div class="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
        <h2 class="text-lg font-bold text-zinc-900 dark:text-white">
          {{ company.name }} Internal Transfer Tax &amp; Savings Matrix at {{ formatMoney(selectedGross, 'USD') }} Base
        </h2>
        <p class="text-xs text-zinc-500 mt-0.5">
          Exact 2026 Federal + FICA + State/NYC income taxes and central 1BR living costs (single filer) compared against primary filing hub ({{ primaryCity.nameEn }}).
        </p>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr class="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-500">
              <th class="py-3 px-4 font-medium">US Office Hub</th>
              <th class="py-3 px-4 font-medium">State/City Tax</th>
              <th class="py-3 px-4 font-medium">Effective Tax</th>
              <th class="py-3 px-4 font-medium">Net Monthly</th>
              <th class="py-3 px-4 font-medium">Living Cost</th>
              <th class="py-3 px-4 font-medium">Monthly Savings</th>
              <th class="py-3 px-4 font-medium">5-Year Delta vs {{ primaryCity.nameEn }}</th>
              <th class="py-3 px-4 font-medium">Simulate</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            <tr
              v-for="row in hubRows"
              :key="row.city.slug"
              class="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30"
            >
              <td class="py-3 px-4 whitespace-nowrap font-semibold text-zinc-900 dark:text-white">
                <NuxtLink :to="`/city/${row.city.slug}/`" class="hover:text-emerald-600">
                  {{ row.city.nameEn }}
                </NuxtLink>
                <span
                  v-if="row.isPrimaryHub"
                  class="ml-1.5 text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                >
                  Primary
                </span>
              </td>
              <td class="py-3 px-4 font-mono" :class="row.stateTaxUsd === 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-zinc-600 dark:text-zinc-400'">
                {{ row.stateTaxUsd === 0 ? '$0 (0%)' : formatMoney(row.stateTaxUsd, 'USD') }}
              </td>
              <td class="py-3 px-4 font-mono text-amber-600 dark:text-amber-400">
                {{ (row.effectiveTaxRate * 100).toFixed(1) }}%
              </td>
              <td class="py-3 px-4 font-mono">{{ formatMoney(row.netMonthlyUsd, 'USD') }}</td>
              <td class="py-3 px-4 font-mono text-zinc-500">{{ formatMoney(row.livingMonthlyUsd, 'USD') }}</td>
              <td class="py-3 px-4 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                {{ formatMoney(row.monthlySavingsUsd, 'USD') }}/mo
              </td>
              <td
                class="py-3 px-4 font-mono font-semibold"
                :class="row.deltaVsHq5yUsd > 0 ? 'text-emerald-600 dark:text-emerald-400' : row.deltaVsHq5yUsd < 0 ? 'text-rose-500' : 'text-zinc-400'"
              >
                {{ row.deltaVsHq5yUsd === 0 ? 'Baseline' : `${row.deltaVsHq5yUsd > 0 ? '+' : ''}${formatMoney(row.deltaVsHq5yUsd, 'USD')}` }}
              </td>
              <td class="py-3 px-4 whitespace-nowrap">
                <NuxtLink
                  v-if="row.city.slug !== primaryCity.slug"
                  :to="`/compare/${primaryCity.slug}-vs-${row.city.slug}/?fromSalary=${selectedGross}&toSalary=${selectedGross}`"
                  class="text-xs font-medium text-emerald-600 hover:underline"
                >
                  Compare →
                </NuxtLink>
                <span v-else class="text-xs text-zinc-400">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- CLS-safe AdSlot -->
    <CommonAdSlot slot-key="compare-mid" min-height="250px" />

    <!-- Relocation Affiliate Offers -->
    <CompareRelocationOffers :from-city="primaryCity" :to-city="bestTransferHub.city" />

    <!-- Related Companies -->
    <section class="space-y-4">
      <h2 class="text-lg font-bold text-zinc-900 dark:text-white">Compare Other Top H-1B Employers</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <NuxtLink
          v-for="rel in relatedCompanies"
          :key="rel.slug"
          :to="`/company/${rel.slug}/`"
          class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 hover:border-emerald-500 transition-colors"
        >
          <div class="text-sm font-semibold text-zinc-900 dark:text-white truncate">{{ rel.name }}</div>
          <div class="text-xs font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
            Median {{ formatMoney(rel.medianUsd, 'USD') }} · {{ rel.lcaTotal.toLocaleString('en-US') }} LCAs
          </div>
        </NuxtLink>
      </div>
    </section>

    <p class="text-xs text-zinc-500 leading-relaxed border-t border-zinc-200 dark:border-zinc-800 pt-6">
      Data Source: {{ COMPANY_DATASET_META.source }}. Legal entity name on DOL filings: {{ company.legalName }}. Figures reflect certified base wages only and exclude RSU stock grants, sign-on bonuses, and performance bonuses.
    </p>
  </div>
</template>
