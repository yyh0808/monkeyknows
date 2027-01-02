<script setup lang="ts">
import { COMPANIES, US_HUB_SLUGS, getCompanyBySlug } from '#shared/engine/companies'
import { MARQUEE_COMPANY_PAIRS, compareCompanyOffers } from '#shared/engine/company-compare'
import { getCityBySlug } from '#shared/engine/compare'

const route = useRoute()
const siteUrl = 'https://citynetpay.com'

const usHubOptions = US_HUB_SLUGS.map(slug => {
  const c = getCityBySlug(slug)!
  return { slug, name: c.nameEn }
})

const quickEmployers = COMPANIES.slice(0, 120)

const slugA = ref(String(route.query.a || 'openai-opco'))
const slugB = ref(String(route.query.b || 'anthropic'))
const searchA = ref('')
const searchB = ref('')

const compA = computed(() => getCompanyBySlug(slugA.value) || COMPANIES[0]!)
const compB = computed(() => getCompanyBySlug(slugB.value) || COMPANIES[1]!)

const cityA = ref(String(route.query.cityA || compA.value.primaryCitySlug))
const cityB = ref(String(route.query.cityB || compB.value.primaryCitySlug))
const baseA = ref<number>(Number(route.query.baseA) || compA.value.medianUsd)
const baseB = ref<number>(Number(route.query.baseB) || compB.value.medianUsd)
const equityA = ref<number>(Number(route.query.equityA) || 0)
const equityB = ref<number>(Number(route.query.equityB) || 0)

watch(slugA, (val) => {
  const c = getCompanyBySlug(val)
  if (c) {
    cityA.value = c.primaryCitySlug
    baseA.value = c.medianUsd
  }
})

watch(slugB, (val) => {
  const c = getCompanyBySlug(val)
  if (c) {
    cityB.value = c.primaryCitySlug
    baseB.value = c.medianUsd
  }
})

const filteredA = computed(() => {
  const q = searchA.value.trim().toLowerCase()
  if (!q) return quickEmployers
  return COMPANIES.filter(c => c.name.toLowerCase().includes(q) || c.slug.includes(q)).slice(0, 40)
})

const filteredB = computed(() => {
  const q = searchB.value.trim().toLowerCase()
  if (!q) return quickEmployers
  return COMPANIES.filter(c => c.name.toLowerCase().includes(q) || c.slug.includes(q)).slice(0, 40)
})

const result = computed(() =>
  compareCompanyOffers(
    { companyQuery: slugA.value, citySlug: cityA.value, baseUsd: baseA.value, equityBonusUsd: equityA.value },
    { companyQuery: slugB.value, citySlug: cityB.value, baseUsd: baseB.value, equityBonusUsd: equityB.value },
    siteUrl
  )
)

const fmtUsd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const fmtPct = (r: number) => `${(r * 100).toFixed(1)}%`

const marqueeCards = MARQUEE_COMPANY_PAIRS.map(p => {
  const ca = getCompanyBySlug(p.a)
  const cb = getCompanyBySlug(p.b)
  return ca && cb ? { ...p, compA: ca, compB: cb, pairSlug: `${ca.slug}-vs-${cb.slug}` } : null
}).filter((x): x is NonNullable<typeof x> => Boolean(x))

useSeoMeta({
  title: 'Tech Offer PK Comparator (2026): Compare Any 2 of 2,500 US H-1B Employers After Tax',
  description: 'Head-to-head 2026 after-tax job offer comparator across Top 2,500 US DOL H-1B employers (OpenAI, Anthropic, Google, NVIDIA, Meta, Stripe). Compare federal & state taxes, rent, 5-year savings & DOL negotiation leverage.',
  ogTitle: 'CityNetPay Offer PK Arena — Compare Any 2 US Tech Offers After Tax',
  ogDescription: 'Compare base + RSU, federal & state taxes, office-hub rent, 5-year savings gap, and official US DOL P25/Median/P75 leverage.'
})

useHead({
  link: [{ rel: 'canonical', href: `${siteUrl}/compare-offers/` }]
})
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
    <!-- Hero -->
    <section class="space-y-3">
      <div class="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
        US DOL OFLC FY2024–FY2026 · 2,500 Employers · 2026 IRS + State Tax Engine
      </div>
      <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
        Head-to-Head Job Offer Comparator (Offer PK)
      </h1>
      <p class="text-zinc-600 dark:text-zinc-400 max-w-3xl">
        Holding two competing offers—or deciding whether to switch companies and hubs? Pick any two of our 2,500 verified US DOL employers, customize base + annual RSU/bonus and office hubs, and see the exact 5-year after-tax wealth difference plus official DOL counter-offer leverage.
      </p>
    </section>

    <!-- Dual Offer Inputs -->
    <section class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Offer A -->
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4">
        <div class="flex items-center justify-between">
          <span class="text-xs font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-bold">Offer A</span>
          <NuxtLink :to="`/company/${compA.slug}/`" class="text-xs text-zinc-500 hover:text-emerald-600 underline">
            Official DOL Median: {{ fmtUsd(compA.medianUsd) }}
          </NuxtLink>
        </div>
        <div class="space-y-2">
          <input
            v-model="searchA"
            type="text"
            placeholder="Filter 2,500 employers (e.g. OpenAI, Google, Stripe)..."
            class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
          >
          <select
            v-model="slugA"
            class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm font-semibold"
          >
            <option v-for="c in filteredA" :key="c.slug" :value="c.slug">
              {{ c.name }} (DOL Median {{ fmtUsd(c.medianUsd) }})
            </option>
          </select>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs text-zinc-500 mb-1">Office Hub</label>
            <select v-model="cityA" class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-2 text-sm">
              <option v-for="h in usHubOptions" :key="h.slug" :value="h.slug">{{ h.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs text-zinc-500 mb-1">Base Salary (USD)</label>
            <input v-model.number="baseA" type="number" min="40000" step="5000" class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-2 text-sm font-mono">
          </div>
          <div>
            <label class="block text-xs text-zinc-500 mb-1">Annual RSU / Bonus</label>
            <input v-model.number="equityA" type="number" min="0" step="5000" class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-2 text-sm font-mono">
          </div>
        </div>
        <div class="text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2 flex flex-wrap justify-between gap-2">
          <span class="text-zinc-500">DOL Band: {{ fmtUsd(compA.p25Usd) }} – {{ fmtUsd(compA.p75Usd) }}</span>
          <span class="font-semibold text-zinc-800 dark:text-zinc-200">{{ result.sideA.dolBandLabel }}</span>
        </div>
      </div>

      <!-- Offer B -->
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4">
        <div class="flex items-center justify-between">
          <span class="text-xs font-mono uppercase tracking-wider text-sky-600 dark:text-sky-400 font-bold">Offer B</span>
          <NuxtLink :to="`/company/${compB.slug}/`" class="text-xs text-zinc-500 hover:text-emerald-600 underline">
            Official DOL Median: {{ fmtUsd(compB.medianUsd) }}
          </NuxtLink>
        </div>
        <div class="space-y-2">
          <input
            v-model="searchB"
            type="text"
            placeholder="Filter 2,500 employers (e.g. Anthropic, NVIDIA, Meta)..."
            class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
          >
          <select
            v-model="slugB"
            class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm font-semibold"
          >
            <option v-for="c in filteredB" :key="c.slug" :value="c.slug">
              {{ c.name }} (DOL Median {{ fmtUsd(c.medianUsd) }})
            </option>
          </select>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs text-zinc-500 mb-1">Office Hub</label>
            <select v-model="cityB" class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-2 text-sm">
              <option v-for="h in usHubOptions" :key="h.slug" :value="h.slug">{{ h.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs text-zinc-500 mb-1">Base Salary (USD)</label>
            <input v-model.number="baseB" type="number" min="40000" step="5000" class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-2 text-sm font-mono">
          </div>
          <div>
            <label class="block text-xs text-zinc-500 mb-1">Annual RSU / Bonus</label>
            <input v-model.number="equityB" type="number" min="0" step="5000" class="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-2 text-sm font-mono">
          </div>
        </div>
        <div class="text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2 flex flex-wrap justify-between gap-2">
          <span class="text-zinc-500">DOL Band: {{ fmtUsd(compB.p25Usd) }} – {{ fmtUsd(compB.p75Usd) }}</span>
          <span class="font-semibold text-zinc-800 dark:text-zinc-200">{{ result.sideB.dolBandLabel }}</span>
        </div>
      </div>
    </section>

    <!-- Winner Banner + Direct Stripe Negotiation Dossier CTA -->
    <section class="rounded-2xl border-2 border-emerald-500/40 bg-emerald-500/5 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
      <div class="space-y-2 max-w-2xl">
        <div class="text-xs font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-bold">
          2026 After-Tax Net Savings Verdict
        </div>
        <h2 class="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white">
          {{ result.verdictEn }}
        </h2>
        <p class="text-sm text-zinc-600 dark:text-zinc-400">
          Annual state/local tax difference:
          <strong class="font-mono text-zinc-900 dark:text-white">{{ fmtUsd(Math.abs(result.stateTaxDeltaAnnualUsd)) }}/yr</strong>.
          Use the official DOL P75 counter-offer gap to negotiate before signing.
        </p>
      </div>
      <div class="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
        <a
          :href="result.dossierUrl"
          class="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm transition"
        >
          Export Counter-Offer PDF Dossier ($9.90) →
        </a>
        <NuxtLink
          :to="`/company-vs/${result.sideA.company.slug}-vs-${result.sideB.company.slug}/`"
          class="inline-flex items-center justify-center px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:border-emerald-500"
        >
          Permalink for this Matchup
        </NuxtLink>
      </div>
    </section>

    <!-- Side-by-Side Breakdown Table -->
    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
      <div class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
        <h2 class="font-bold text-lg text-zinc-900 dark:text-white">Side-by-Side 2026 Financial Breakdown</h2>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-zinc-50 dark:bg-zinc-950 text-xs uppercase text-zinc-500">
            <tr>
              <th class="text-left px-6 py-3">Metric</th>
              <th class="text-right px-6 py-3">{{ result.sideA.company.name }} ({{ result.sideA.city.nameEn }})</th>
              <th class="text-right px-6 py-3">{{ result.sideB.company.name }} ({{ result.sideB.city.nameEn }})</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800 font-mono">
            <tr>
              <td class="px-6 py-3 font-sans text-zinc-600 dark:text-zinc-400">Total Annual Comp (Base + RSU/Bonus)</td>
              <td class="px-6 py-3 text-right font-semibold">{{ fmtUsd(result.sideA.totalCompUsd) }}</td>
              <td class="px-6 py-3 text-right font-semibold">{{ fmtUsd(result.sideB.totalCompUsd) }}</td>
            </tr>
            <tr>
              <td class="px-6 py-3 font-sans text-zinc-600 dark:text-zinc-400">Effective All-In Tax Rate (2026)</td>
              <td class="px-6 py-3 text-right">{{ fmtPct(result.sideA.effectiveTaxRate) }}</td>
              <td class="px-6 py-3 text-right">{{ fmtPct(result.sideB.effectiveTaxRate) }}</td>
            </tr>
            <tr>
              <td class="px-6 py-3 font-sans text-zinc-600 dark:text-zinc-400">State & Local Income Tax / yr</td>
              <td class="px-6 py-3 text-right">{{ fmtUsd(result.sideA.stateTaxUsd) }}</td>
              <td class="px-6 py-3 text-right">{{ fmtUsd(result.sideB.stateTaxUsd) }}</td>
            </tr>
            <tr>
              <td class="px-6 py-3 font-sans text-zinc-600 dark:text-zinc-400">Net Take-Home Pay / mo</td>
              <td class="px-6 py-3 text-right font-semibold text-emerald-700 dark:text-emerald-400">{{ fmtUsd(result.sideA.netMonthlyUsd) }}</td>
              <td class="px-6 py-3 text-right font-semibold text-sky-700 dark:text-sky-400">{{ fmtUsd(result.sideB.netMonthlyUsd) }}</td>
            </tr>
            <tr>
              <td class="px-6 py-3 font-sans text-zinc-600 dark:text-zinc-400">Hub Baseline Rent + Living / mo</td>
              <td class="px-6 py-3 text-right">{{ fmtUsd(result.sideA.livingMonthlyUsd) }}</td>
              <td class="px-6 py-3 text-right">{{ fmtUsd(result.sideB.livingMonthlyUsd) }}</td>
            </tr>
            <tr class="bg-emerald-500/5">
              <td class="px-6 py-3.5 font-sans font-bold text-zinc-900 dark:text-white">Real Net Monthly Savings</td>
              <td class="px-6 py-3.5 text-right font-bold text-zinc-900 dark:text-white">{{ fmtUsd(result.sideA.monthlySavingsUsd) }}/mo</td>
              <td class="px-6 py-3.5 text-right font-bold text-zinc-900 dark:text-white">{{ fmtUsd(result.sideB.monthlySavingsUsd) }}/mo</td>
            </tr>
            <tr class="bg-emerald-500/5">
              <td class="px-6 py-3.5 font-sans font-bold text-zinc-900 dark:text-white">5-Year Cumulative Net Savings</td>
              <td class="px-6 py-3.5 text-right font-bold text-emerald-700 dark:text-emerald-400">{{ fmtUsd(result.sideA.fiveYearSavingsUsd) }}</td>
              <td class="px-6 py-3.5 text-right font-bold text-sky-700 dark:text-sky-400">{{ fmtUsd(result.sideB.fiveYearSavingsUsd) }}</td>
            </tr>
            <tr>
              <td class="px-6 py-3 font-sans text-zinc-600 dark:text-zinc-400">Official US DOL P25 / Median / P75 Base</td>
              <td class="px-6 py-3 text-right text-xs">{{ fmtUsd(compA.p25Usd) }} / {{ fmtUsd(compA.medianUsd) }} / {{ fmtUsd(compA.p75Usd) }}</td>
              <td class="px-6 py-3 text-right text-xs">{{ fmtUsd(compB.p25Usd) }} / {{ fmtUsd(compB.medianUsd) }} / {{ fmtUsd(compB.p75Usd) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 40 Popular Head-to-Head Matchups -->
    <section class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-xl font-bold text-zinc-900 dark:text-white">Popular 2026 Tech & Finance Offer Matchups (40)</h2>
        <NuxtLink to="/us-salaries/" class="text-sm text-emerald-600 hover:underline font-medium">
          Browse US Salaries by State →
        </NuxtLink>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <NuxtLink
          v-for="m in marqueeCards"
          :key="m.pairSlug"
          :to="`/company-vs/${m.pairSlug}/`"
          class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 hover:border-emerald-500 transition space-y-1"
        >
          <div class="font-semibold text-sm text-zinc-900 dark:text-white">
            {{ m.compA.name }} vs {{ m.compB.name }}
          </div>
          <div class="text-xs font-mono text-zinc-500">
            {{ fmtUsd(m.compA.medianUsd) }} vs {{ fmtUsd(m.compB.medianUsd) }} DOL base
          </div>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
