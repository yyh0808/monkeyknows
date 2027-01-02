<script setup lang="ts">
import { US_OCCUPATIONS, US_OCCUPATIONS_META, rankStatesForOccupation } from '#shared/engine/us-occupations'

const siteUrl = 'https://citynetpay.com'
const fmtUsd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const search = ref('')

const cards = US_OCCUPATIONS.map(occ => {
  const ranked = rankStatesForOccupation(occ, 'realPurchasingPower')
  const best = ranked[0]
  return { occ, best }
})

const filteredCards = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return cards
  return cards.filter(c => c.occ.title.toLowerCase().includes(q) || c.occ.socCode.includes(q))
})

const totalFilings = US_OCCUPATIONS.reduce((acc, o) => acc + o.totalFilings, 0)

useSeoMeta({
  title: `2026 US Salaries by State: Top ${US_OCCUPATIONS.length} DOL Occupations Ranked After Tax & Cost of Living`,
  description: `Official US DOL salary data (${totalFilings.toLocaleString('en-US')} certified filings) across ${US_OCCUPATIONS.length} high-demand US occupations (Software, Physicians, Lawyers, Finance, Engineering) and 35 US states—ranked by 2026 after-tax take-home pay and BEA real purchasing power.`,
  ogTitle: `2026 US Salaries by State — Top ${US_OCCUPATIONS.length} After-Tax & Purchasing Power Rankings`,
  ogDescription: 'Compare Software Developers, Physicians, Lawyers, Financial Managers, Engineers & 95 more US occupations across all major US states.'
})

useHead({
  link: [{ rel: 'canonical', href: `${siteUrl}/us-salaries/` }]
})
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
    <header class="space-y-3">
      <div class="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
        US DOL OFLC + 2026 IRS/State Taxes + BEA RPP · {{ totalFilings.toLocaleString('en-US') }} Filings
      </div>
      <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
        2026 US Salaries by State (After Tax & Purchasing Power)
      </h1>
      <p class="text-zinc-600 dark:text-zinc-400 max-w-3xl">
        Which US state actually lets you keep the most money in your occupation? We combine {{ totalFilings.toLocaleString('en-US') }} official US Department of Labor wage filings with 2026 federal + state income taxes and US BEA Regional Price Parities across 35 states.
      </p>
      <div class="flex flex-wrap items-center gap-3 pt-1">
        <input
          v-model="search"
          type="text"
          :placeholder="`Filter ${US_OCCUPATIONS.length} occupations (e.g. Lawyer, Physician, Manager, Engineer)...`"
          class="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3.5 py-2 text-sm w-full sm:w-80"
        >
        <NuxtLink to="/compare-offers/" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold">
          Compare 2 Company Offers (Offer PK) →
        </NuxtLink>
        <NuxtLink to="/sponsors/" class="px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm font-medium hover:border-emerald-500">
          Export Sponsor CSV Lists
        </NuxtLink>
      </div>
    </header>

    <section class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <NuxtLink
        v-for="item in filteredCards"
        :key="item.occ.slug"
        :to="`/us-salaries/${item.occ.slug}/`"
        class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 hover:border-emerald-500 transition flex flex-col justify-between gap-4"
      >
        <div class="space-y-2">
          <div class="flex items-center justify-between text-xs font-mono text-zinc-500">
            <span>SOC {{ item.occ.socCode }}</span>
            <span>{{ item.occ.totalFilings.toLocaleString('en-US') }} filings</span>
          </div>
          <h2 class="font-bold text-base text-zinc-900 dark:text-white leading-snug">
            {{ item.occ.title }}
          </h2>
          <div class="text-xs font-mono text-zinc-600 dark:text-zinc-400">
            US Median: <strong class="text-zinc-900 dark:text-white">{{ fmtUsd(item.occ.nationalMedianUsd) }}</strong>
            (P25 {{ fmtUsd(item.occ.nationalP25Usd) }} – P75 {{ fmtUsd(item.occ.nationalP75Usd) }})
          </div>
        </div>
        <div v-if="item.best" class="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs">
          <span class="text-zinc-500">#1 Real Purchasing Power</span>
          <span class="font-mono font-bold text-emerald-700 dark:text-emerald-400">
            {{ item.best.stateName }} ({{ fmtUsd(item.best.realPurchasingPowerUsd) }})
          </span>
        </div>
      </NuxtLink>
    </section>

    <footer class="text-xs text-zinc-500 border-t border-zinc-200 dark:border-zinc-800 pt-4">
      Source: {{ US_OCCUPATIONS_META.source }} · Last updated {{ US_OCCUPATIONS_META.updatedAt }}. Base salary only; excludes RSU equity and discretionary bonuses.
    </footer>
  </div>
</template>
