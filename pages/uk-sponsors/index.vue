<script setup lang="ts">
import { UK_SPONSORS_META, UK_SPONSOR_CITIES } from '#shared/engine/uk-sponsors'

const siteUrl = 'https://citynetpay.com'

useSeoMeta({
  title: `UK Skilled Worker Visa Sponsor List (2026): ${UK_SPONSORS_META.warehouseTotalSponsors.toLocaleString('en-US')} Official Home Office Employers`,
  description: `Browse ${UK_SPONSORS_META.warehouseTotalSponsors.toLocaleString('en-US')} official UK Home Office Licensed Worker Sponsors (${UK_SPONSORS_META.warehouseSkilledWorker.toLocaleString('en-US')} Skilled Worker) across London, Manchester, Birmingham, Edinburgh, Cambridge, Oxford & 9 more UK hubs.`,
  ogTitle: '2026 UK Skilled Worker Visa Sponsor Directory | CityNetPay',
  ogDescription: 'Official GOV.UK Home Office register broken down by UK city with A-rated employer scores and 1-click CSV export.'
})

useHead({
  link: [{ rel: 'canonical', href: `${siteUrl}/uk-sponsors/` }]
})
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
    <header class="space-y-3">
      <div class="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
        Official GOV.UK Home Office Register · Updated {{ UK_SPONSORS_META.updatedAt }}
      </div>
      <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
        UK Skilled Worker Visa Sponsors by City (2026)
      </h1>
      <p class="text-zinc-600 dark:text-zinc-400 max-w-3xl">
        Direct from the official UK Home Office register: <strong class="text-zinc-900 dark:text-white font-mono">{{ UK_SPONSORS_META.warehouseTotalSponsors.toLocaleString('en-US') }}</strong> licensed UK organisations (<strong class="font-mono">{{ UK_SPONSORS_META.warehouseSkilledWorker.toLocaleString('en-US') }}</strong> Skilled Worker). Pick a UK hub to inspect top A-rated sponsors or export filtered CSV lists.
      </p>
      <div class="flex flex-wrap gap-3 pt-1">
        <NuxtLink to="/sponsors/?dataset=uk" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold">
          Filter & Export UK Sponsors CSV ($19.90) →
        </NuxtLink>
        <NuxtLink to="/guides/uk-100k-tax-trap-and-relocation-2026/" class="px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm font-medium hover:border-emerald-500">
          UK £100k Tax Trap Guide
        </NuxtLink>
      </div>
    </header>

    <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <NuxtLink
        v-for="c in UK_SPONSOR_CITIES"
        :key="c.slug"
        :to="`/uk-sponsors/${c.slug}/`"
        class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 hover:border-emerald-500 transition space-y-3"
      >
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-zinc-900 dark:text-white">{{ c.name }}</h2>
          <span class="text-xs font-mono text-zinc-500">{{ c.region }}</span>
        </div>
        <div class="grid grid-cols-2 gap-2 text-xs font-mono">
          <div class="rounded-lg bg-zinc-50 dark:bg-zinc-950 p-2.5">
            <div class="text-zinc-500 font-sans">Total Sponsors</div>
            <div class="text-base font-bold text-emerald-700 dark:text-emerald-400">{{ c.totalSponsors.toLocaleString('en-US') }}</div>
          </div>
          <div class="rounded-lg bg-zinc-50 dark:bg-zinc-950 p-2.5">
            <div class="text-zinc-500 font-sans">Skilled Worker</div>
            <div class="text-base font-bold text-zinc-900 dark:text-white">{{ c.skilledWorkerCount.toLocaleString('en-US') }}</div>
          </div>
        </div>
        <div class="text-xs text-zinc-500 flex justify-between">
          <span>A-Rated: {{ c.aRatedCount.toLocaleString('en-US') }}</span>
          <span>GBM Route: {{ c.gbmCount.toLocaleString('en-US') }}</span>
        </div>
      </NuxtLink>
    </section>

    <footer class="text-xs text-zinc-500 border-t border-zinc-200 dark:border-zinc-800 pt-4">
      Source: {{ UK_SPONSORS_META.source }}. Open Government Licence v3.0. Not UK OISC immigration advice.
    </footer>
  </div>
</template>
