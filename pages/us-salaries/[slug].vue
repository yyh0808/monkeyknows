<script setup lang="ts">
import {
  US_OCCUPATIONS,
  getOccupationTrend,
  getUsOccupationBySlug,
  rankStatesForOccupation
} from '#shared/engine/us-occupations'

const route = useRoute()
const siteUrl = 'https://citynetpay.com'
const slug = String(route.params.slug || '')
const occ = getUsOccupationBySlug(slug)

if (!occ) {
  throw createError({ statusCode: 404, statusMessage: 'US occupation not found' })
}

const sortBy = ref<'realPurchasingPower' | 'netAnnual' | 'medianGross'>('realPurchasingPower')
const rankedStates = computed(() => rankStatesForOccupation(occ, sortBy.value))
const trend = getOccupationTrend(occ)
const topState = rankedStates.value[0]
const growthPct = trend.length >= 2 && trend[0]!.medianUsd > 0
  ? (((trend[trend.length - 1]!.medianUsd - trend[0]!.medianUsd) / trend[0]!.medianUsd) * 100).toFixed(1)
  : null

const fmtUsd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const fmtPct = (r: number) => `${(r * 100).toFixed(1)}%`

const otherOccupations = US_OCCUPATIONS.filter(o => o.slug !== occ.slug).slice(0, 8)

useSeoMeta({
  title: `${occ.title} Salary by State (2026): ${fmtUsd(occ.nationalMedianUsd)} Median Ranked After Tax`,
  description: `Compare ${occ.title} (${occ.totalFilings.toLocaleString('en-US')} US DOL filings) across ${occ.stateCount} US states ranked by 2026 after-tax net pay, state income tax, and BEA real purchasing power.`,
  ogTitle: `${occ.title} Salary by State — 2026 After-Tax & Purchasing Power`,
  ogDescription: topState
    ? `#1 state for ${occ.title} real purchasing power: ${topState.stateName} (${fmtUsd(topState.realPurchasingPowerUsd)} BEA-adjusted net pay).`
    : `Official US DOL salary breakdown across ${occ.stateCount} US states.`
})

useHead({
  link: [{ rel: 'canonical', href: `${siteUrl}/us-salaries/${occ.slug}/` }]
})
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
    <nav class="text-xs text-zinc-500 flex items-center gap-2">
      <NuxtLink to="/" class="hover:text-emerald-600">Home</NuxtLink>
      <span>/</span>
      <NuxtLink to="/us-salaries/" class="hover:text-emerald-600">US Salaries by State</NuxtLink>
      <span>/</span>
      <span class="text-zinc-800 dark:text-zinc-200">{{ occ.title }}</span>
    </nav>

    <header class="space-y-3">
      <div class="inline-flex items-center gap-2 text-xs font-mono px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
        SOC {{ occ.socCode }} · {{ occ.totalFilings.toLocaleString('en-US') }} US DOL LCA Filings · {{ occ.stateCount }} States
      </div>
      <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
        {{ occ.title }} Salary by State (2026 After-Tax Ranking)
      </h1>
      <p class="text-zinc-600 dark:text-zinc-400 max-w-3xl">
        Official US national median base salary is <strong class="text-zinc-900 dark:text-white font-mono">{{ fmtUsd(occ.nationalMedianUsd) }}</strong>
        (P25 {{ fmtUsd(occ.nationalP25Usd) }} – P75 {{ fmtUsd(occ.nationalP75Usd) }}).
        <span v-if="topState">
          After 2026 federal + state income taxes and BEA Regional Price Parities, <strong class="text-emerald-700 dark:text-emerald-400">{{ topState.stateName }}</strong> leads in real purchasing power at <strong class="font-mono">{{ fmtUsd(topState.realPurchasingPowerUsd) }}/yr</strong>.
        </span>
      </p>
    </header>

    <!-- KPI Summary Cards -->
    <section class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
        <div class="text-xs text-zinc-500">US National Median (DOL)</div>
        <div class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-white mt-1">{{ fmtUsd(occ.nationalMedianUsd) }}</div>
      </div>
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
        <div class="text-xs text-zinc-500">Top 25% Threshold (P75)</div>
        <div class="text-2xl font-extrabold font-mono text-emerald-700 dark:text-emerald-400 mt-1">{{ fmtUsd(occ.nationalP75Usd) }}</div>
      </div>
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
        <div class="text-xs text-zinc-500">Multi-Year Median Growth</div>
        <div class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-white mt-1">
          {{ growthPct ? `${Number(growthPct) >= 0 ? '+' : ''}${growthPct}%` : '—' }}
        </div>
      </div>
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
        <div class="text-xs text-zinc-500">#1 State (BEA Purchasing Power)</div>
        <div class="text-xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">{{ topState?.stateName || '—' }}</div>
      </div>
    </section>

    <!-- State Ranking Table -->
    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
      <div class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
        <h2 class="font-bold text-lg text-zinc-900 dark:text-white">
          Top {{ rankedStates.length }} US States for {{ occ.title }}
        </h2>
        <div class="flex items-center gap-1.5 text-xs">
          <button
            v-for="opt in [
              { key: 'realPurchasingPower', label: 'Real Purchasing Power' },
              { key: 'netAnnual', label: 'After-Tax Net Pay' },
              { key: 'medianGross', label: 'Gross Median' }
            ]"
            :key="opt.key"
            type="button"
            class="px-3 py-1.5 rounded-lg border font-medium transition"
            :class="sortBy === opt.key
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-emerald-500'"
            @click="sortBy = opt.key as any"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-zinc-50 dark:bg-zinc-950 text-xs uppercase text-zinc-500">
            <tr>
              <th class="text-left px-4 py-3">#</th>
              <th class="text-left px-4 py-3">State</th>
              <th class="text-right px-4 py-3">DOL Filings</th>
              <th class="text-right px-4 py-3">Gross Median</th>
              <th class="text-right px-4 py-3">State Tax</th>
              <th class="text-right px-4 py-3">Eff. Tax</th>
              <th class="text-right px-4 py-3">2026 Net Pay / yr</th>
              <th class="text-right px-4 py-3">BEA RPP</th>
              <th class="text-right px-4 py-3">Real Purchasing Power</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800 font-mono">
            <tr v-for="(row, idx) in rankedStates" :key="row.stateCode" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
              <td class="px-4 py-2.5 text-zinc-400">{{ idx + 1 }}</td>
              <td class="px-4 py-2.5 font-sans font-semibold text-zinc-900 dark:text-white">
                {{ row.stateName }} ({{ row.stateCode }})
                <span v-if="row.isZeroTax" class="ml-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                  0% STATE TAX
                </span>
              </td>
              <td class="px-4 py-2.5 text-right text-zinc-500">{{ row.filings.toLocaleString('en-US') }}</td>
              <td class="px-4 py-2.5 text-right">{{ fmtUsd(row.medianGrossUsd) }}</td>
              <td class="px-4 py-2.5 text-right">{{ fmtUsd(row.stateTaxUsd) }}</td>
              <td class="px-4 py-2.5 text-right">{{ fmtPct(row.effectiveTaxRate) }}</td>
              <td class="px-4 py-2.5 text-right font-semibold">{{ fmtUsd(row.netAnnualUsd) }}</td>
              <td class="px-4 py-2.5 text-right text-zinc-500">{{ row.beaRpp.toFixed(1) }}</td>
              <td class="px-4 py-2.5 text-right font-bold text-emerald-700 dark:text-emerald-400">{{ fmtUsd(row.realPurchasingPowerUsd) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Historical Trend + Negotiation CTA -->
    <section class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="lg:col-span-2 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
        <div class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <h2 class="font-bold text-base text-zinc-900 dark:text-white">Official US DOL Multi-Year Wage Trend</h2>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm font-mono">
            <thead class="bg-zinc-50 dark:bg-zinc-950 text-xs uppercase text-zinc-500">
              <tr>
                <th class="text-left px-5 py-2.5">Fiscal Year</th>
                <th class="text-right px-5 py-2.5">Filings</th>
                <th class="text-right px-5 py-2.5">P25 Base</th>
                <th class="text-right px-5 py-2.5">Median Base</th>
                <th class="text-right px-5 py-2.5">P75 Base</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
              <tr v-for="y in trend" :key="y.fiscalYear">
                <td class="px-5 py-2.5 font-semibold">FY{{ y.fiscalYear }}</td>
                <td class="px-5 py-2.5 text-right text-zinc-500">{{ y.filings.toLocaleString('en-US') }}</td>
                <td class="px-5 py-2.5 text-right">{{ fmtUsd(y.p25Usd) }}</td>
                <td class="px-5 py-2.5 text-right font-bold text-emerald-700 dark:text-emerald-400">{{ fmtUsd(y.medianUsd) }}</td>
                <td class="px-5 py-2.5 text-right">{{ fmtUsd(y.p75Usd) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="rounded-2xl border-2 border-emerald-500/40 bg-emerald-500/5 p-6 flex flex-col justify-between gap-4">
        <div class="space-y-2">
          <div class="text-xs font-mono uppercase text-emerald-700 dark:text-emerald-400 font-bold">Negotiate Your Offer</div>
          <h3 class="text-lg font-bold text-zinc-900 dark:text-white">Relocating or Comparing Two Offers?</h3>
          <p class="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Turn these official US DOL benchmarks into an executive 4-section Counter-Offer & Relocation PDF Dossier comparing federal/state taxes, rent, and 5-year savings.
          </p>
        </div>
        <div class="space-y-2">
          <NuxtLink
            :to="`/dossier/?from=san-francisco&fromSalary=${occ.nationalMedianUsd}&to=austin&toSalary=${occ.nationalP75Usd}`"
            class="block text-center px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm"
          >
            Generate Negotiation PDF ($9.90) →
          </NuxtLink>
          <NuxtLink
            to="/compare-offers/"
            class="block text-center px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-medium hover:border-emerald-500"
          >
            Compare Two Specific Employers
          </NuxtLink>
        </div>
      </div>
    </section>

    <section class="space-y-3">
      <h2 class="font-bold text-base text-zinc-900 dark:text-white">Explore More US Occupations by State</h2>
      <div class="flex flex-wrap gap-2">
        <NuxtLink
          v-for="o in otherOccupations"
          :key="o.slug"
          :to="`/us-salaries/${o.slug}/`"
          class="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs hover:border-emerald-500"
        >
          {{ o.title }} ({{ fmtUsd(o.nationalMedianUsd) }})
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
