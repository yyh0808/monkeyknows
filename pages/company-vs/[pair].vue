<script setup lang="ts">
import { US_HUB_SLUGS } from '#shared/engine/companies'
import { MARQUEE_COMPANY_PAIRS, compareCompanyOffers, parseCompanyPairSlug } from '#shared/engine/company-compare'
import { getCityBySlug } from '#shared/engine/compare'

const route = useRoute()
const siteUrl = 'https://citynetpay.com'
const pairParam = String(route.params.pair || '')
const parsed = parseCompanyPairSlug(pairParam)

if (!parsed) {
  throw createError({ statusCode: 404, statusMessage: 'Company matchup not found' })
}

const { companyA, companyB } = parsed
const usHubOptions = US_HUB_SLUGS.map(slug => ({ slug, name: getCityBySlug(slug)!.nameEn }))

const cityA = ref(companyA.primaryCitySlug)
const cityB = ref(companyB.primaryCitySlug)
const baseA = ref(companyA.medianUsd)
const baseB = ref(companyB.medianUsd)
const equityA = ref(0)
const equityB = ref(0)

const result = computed(() =>
  compareCompanyOffers(
    { companyQuery: companyA.slug, citySlug: cityA.value, baseUsd: baseA.value, equityBonusUsd: equityA.value },
    { companyQuery: companyB.slug, citySlug: cityB.value, baseUsd: baseB.value, equityBonusUsd: equityB.value },
    siteUrl
  )
)

const fmtUsd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const fmtPct = (r: number) => `${(r * 100).toFixed(1)}%`

const relatedMatchups = MARQUEE_COMPANY_PAIRS
  .filter(p => (p.a === companyA.slug || p.b === companyA.slug || p.a === companyB.slug || p.b === companyB.slug) && `${p.a}-vs-${p.b}` !== `${companyA.slug}-vs-${companyB.slug}`)
  .slice(0, 6)

useSeoMeta({
  title: `${companyA.name} vs ${companyB.name} Salary After Tax (2026): ${fmtUsd(companyA.medianUsd)} vs ${fmtUsd(companyB.medianUsd)}`,
  description: `Compare ${companyA.name} (${fmtUsd(companyA.medianUsd)} US DOL median base) vs ${companyB.name} (${fmtUsd(companyB.medianUsd)} median base) after 2026 federal & state taxes, rent, and 5-year net savings.`,
  ogTitle: `${companyA.name} vs ${companyB.name} — 2026 After-Tax Salary & 5-Year Savings`,
  ogDescription: result.value.verdictEn
})

useHead({
  link: [{ rel: 'canonical', href: `${siteUrl}/company-vs/${companyA.slug}-vs-${companyB.slug}/` }]
})
</script>

<template>
  <div class="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
    <nav class="text-xs text-zinc-500 flex items-center gap-2">
      <NuxtLink to="/" class="hover:text-emerald-600">Home</NuxtLink>
      <span>/</span>
      <NuxtLink to="/compare-offers/" class="hover:text-emerald-600">Offer PK Comparator</NuxtLink>
      <span>/</span>
      <span class="text-zinc-800 dark:text-zinc-200">{{ companyA.name }} vs {{ companyB.name }}</span>
    </nav>

    <header class="space-y-3">
      <div class="inline-flex items-center gap-2 text-xs font-mono px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
        US DOL FY2024–FY2026 Verified · {{ companyA.lcaTotal.toLocaleString('en-US') }} vs {{ companyB.lcaTotal.toLocaleString('en-US') }} LCA Filings
      </div>
      <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
        {{ companyA.name }} vs {{ companyB.name }} Salary After Tax (2026)
      </h1>
      <p class="text-zinc-600 dark:text-zinc-400">
        {{ result.verdictEn }} Adjust your exact offer base, RSU/bonus, and office hub below.
      </p>
    </header>

    <!-- Interactive Controls -->
    <section class="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3">
        <div class="flex items-center justify-between">
          <NuxtLink :to="`/company/${companyA.slug}/`" class="font-bold text-zinc-900 dark:text-white hover:text-emerald-600">
            {{ companyA.name }}
          </NuxtLink>
          <span class="text-xs font-mono text-emerald-600">{{ result.sideA.dolBandLabel }}</span>
        </div>
        <div class="grid grid-cols-3 gap-2.5">
          <div>
            <label class="block text-xs text-zinc-500 mb-1">Hub</label>
            <select v-model="cityA" class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1.5 text-xs">
              <option v-for="h in usHubOptions" :key="h.slug" :value="h.slug">{{ h.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs text-zinc-500 mb-1">Base (USD)</label>
            <input v-model.number="baseA" type="number" step="5000" class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1.5 text-xs font-mono">
          </div>
          <div>
            <label class="block text-xs text-zinc-500 mb-1">RSU/Bonus</label>
            <input v-model.number="equityA" type="number" step="5000" class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1.5 text-xs font-mono">
          </div>
        </div>
        <div class="text-xs text-zinc-500 font-mono">
          DOL P25 {{ fmtUsd(companyA.p25Usd) }} · Median {{ fmtUsd(companyA.medianUsd) }} · P75 {{ fmtUsd(companyA.p75Usd) }}
        </div>
      </div>

      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3">
        <div class="flex items-center justify-between">
          <NuxtLink :to="`/company/${companyB.slug}/`" class="font-bold text-zinc-900 dark:text-white hover:text-emerald-600">
            {{ companyB.name }}
          </NuxtLink>
          <span class="text-xs font-mono text-sky-600">{{ result.sideB.dolBandLabel }}</span>
        </div>
        <div class="grid grid-cols-3 gap-2.5">
          <div>
            <label class="block text-xs text-zinc-500 mb-1">Hub</label>
            <select v-model="cityB" class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1.5 text-xs">
              <option v-for="h in usHubOptions" :key="h.slug" :value="h.slug">{{ h.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs text-zinc-500 mb-1">Base (USD)</label>
            <input v-model.number="baseB" type="number" step="5000" class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1.5 text-xs font-mono">
          </div>
          <div>
            <label class="block text-xs text-zinc-500 mb-1">RSU/Bonus</label>
            <input v-model.number="equityB" type="number" step="5000" class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1.5 text-xs font-mono">
          </div>
        </div>
        <div class="text-xs text-zinc-500 font-mono">
          DOL P25 {{ fmtUsd(companyB.p25Usd) }} · Median {{ fmtUsd(companyB.medianUsd) }} · P75 {{ fmtUsd(companyB.p75Usd) }}
        </div>
      </div>
    </section>

    <!-- Verdict & Monetization CTA -->
    <section class="rounded-2xl border-2 border-emerald-500/40 bg-emerald-500/5 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div class="text-xs font-mono uppercase text-emerald-700 dark:text-emerald-400 font-bold mb-1">5-Year Net Wealth Gap</div>
        <div class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-white">
          {{ result.winner === 'tie' ? 'Dead Heat' : `${result.winnerName} +${fmtUsd(Math.abs(result.fiveYearSavingsDiffUsd))}` }}
        </div>
        <div class="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
          Monthly savings delta: {{ fmtUsd(Math.abs(result.monthlySavingsDiffUsd)) }}/mo · State tax gap: {{ fmtUsd(Math.abs(result.stateTaxDeltaAnnualUsd)) }}/yr
        </div>
      </div>
      <a
        :href="result.dossierUrl"
        class="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shrink-0"
      >
        Get Counter-Offer PDF Dossier ($9.90) →
      </a>
    </section>

    <!-- Financial Table -->
    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-zinc-50 dark:bg-zinc-950 text-xs uppercase text-zinc-500">
            <tr>
              <th class="text-left px-5 py-3">2026 Comparison Metric</th>
              <th class="text-right px-5 py-3">{{ companyA.name }} ({{ result.sideA.city.nameEn }})</th>
              <th class="text-right px-5 py-3">{{ companyB.name }} ({{ result.sideB.city.nameEn }})</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800 font-mono">
            <tr>
              <td class="px-5 py-3 font-sans text-zinc-600 dark:text-zinc-400">Total Comp Simulated</td>
              <td class="px-5 py-3 text-right font-semibold">{{ fmtUsd(result.sideA.totalCompUsd) }}</td>
              <td class="px-5 py-3 text-right font-semibold">{{ fmtUsd(result.sideB.totalCompUsd) }}</td>
            </tr>
            <tr>
              <td class="px-5 py-3 font-sans text-zinc-600 dark:text-zinc-400">Federal + FICA Tax / yr</td>
              <td class="px-5 py-3 text-right">{{ fmtUsd(result.sideA.federalAndFicaUsd) }}</td>
              <td class="px-5 py-3 text-right">{{ fmtUsd(result.sideB.federalAndFicaUsd) }}</td>
            </tr>
            <tr>
              <td class="px-5 py-3 font-sans text-zinc-600 dark:text-zinc-400">State & City Tax / yr</td>
              <td class="px-5 py-3 text-right">{{ fmtUsd(result.sideA.stateTaxUsd) }}</td>
              <td class="px-5 py-3 text-right">{{ fmtUsd(result.sideB.stateTaxUsd) }}</td>
            </tr>
            <tr>
              <td class="px-5 py-3 font-sans text-zinc-600 dark:text-zinc-400">Effective Tax Rate</td>
              <td class="px-5 py-3 text-right">{{ fmtPct(result.sideA.effectiveTaxRate) }}</td>
              <td class="px-5 py-3 text-right">{{ fmtPct(result.sideB.effectiveTaxRate) }}</td>
            </tr>
            <tr>
              <td class="px-5 py-3 font-sans text-zinc-600 dark:text-zinc-400">Monthly Net Take-Home</td>
              <td class="px-5 py-3 text-right font-semibold">{{ fmtUsd(result.sideA.netMonthlyUsd) }}</td>
              <td class="px-5 py-3 text-right font-semibold">{{ fmtUsd(result.sideB.netMonthlyUsd) }}</td>
            </tr>
            <tr>
              <td class="px-5 py-3 font-sans text-zinc-600 dark:text-zinc-400">Baseline Rent & Living / mo</td>
              <td class="px-5 py-3 text-right">{{ fmtUsd(result.sideA.livingMonthlyUsd) }}</td>
              <td class="px-5 py-3 text-right">{{ fmtUsd(result.sideB.livingMonthlyUsd) }}</td>
            </tr>
            <tr class="bg-emerald-500/5 font-bold">
              <td class="px-5 py-3.5 font-sans text-zinc-900 dark:text-white">Real Net Monthly Savings</td>
              <td class="px-5 py-3.5 text-right">{{ fmtUsd(result.sideA.monthlySavingsUsd) }}/mo</td>
              <td class="px-5 py-3.5 text-right">{{ fmtUsd(result.sideB.monthlySavingsUsd) }}/mo</td>
            </tr>
            <tr class="bg-emerald-500/5 font-bold">
              <td class="px-5 py-3.5 font-sans text-zinc-900 dark:text-white">5-Year Cumulative Net Savings</td>
              <td class="px-5 py-3.5 text-right text-emerald-700 dark:text-emerald-400">{{ fmtUsd(result.sideA.fiveYearSavingsUsd) }}</td>
              <td class="px-5 py-3.5 text-right text-sky-700 dark:text-sky-400">{{ fmtUsd(result.sideB.fiveYearSavingsUsd) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="relatedMatchups.length" class="space-y-3">
      <h2 class="font-bold text-lg text-zinc-900 dark:text-white">Related Offer Matchups</h2>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <NuxtLink
          v-for="r in relatedMatchups"
          :key="`${r.a}-vs-${r.b}`"
          :to="`/company-vs/${r.a}-vs-${r.b}/`"
          class="rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-3 text-xs font-medium hover:border-emerald-500"
        >
          {{ r.a }} vs {{ r.b }} →
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
