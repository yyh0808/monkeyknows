<script setup lang="ts">
import {
  UK_SPONSORS_META,
  UK_SPONSOR_CITIES,
  filterUkSponsors,
  getUkSponsorCityBySlug
} from '#shared/engine/uk-sponsors'

const route = useRoute()
const siteUrl = 'https://citynetpay.com'
const citySlug = String(route.params.city || '').toLowerCase()
const cityInfo = getUkSponsorCityBySlug(citySlug)

if (!cityInfo) {
  throw createError({ statusCode: 404, statusMessage: 'UK sponsor hub not found' })
}

const search = ref('')
const matches = computed(() => filterUkSponsors({ citySlug: cityInfo.slug, q: search.value }))
const preview = computed(() => matches.value.slice(0, 25))
const otherCities = UK_SPONSOR_CITIES.filter(c => c.slug !== cityInfo.slug)

useSeoMeta({
  title: `${cityInfo.name} UK Skilled Worker Visa Sponsors (2026): ${cityInfo.totalSponsors.toLocaleString('en-US')} Licensed Companies`,
  description: `Official GOV.UK Home Office list of ${cityInfo.totalSponsors.toLocaleString('en-US')} licensed visa sponsors in ${cityInfo.name} (${cityInfo.skilledWorkerCount.toLocaleString('en-US')} Skilled Worker, ${cityInfo.aRatedCount.toLocaleString('en-US')} A-rated). Search top employers or export CSV.`,
  ogTitle: `${cityInfo.name} UK Skilled Worker Sponsors (${cityInfo.totalSponsors.toLocaleString('en-US')} Companies)`,
  ogDescription: `Verified GOV.UK Home Office A-rated visa sponsors in ${cityInfo.name}, ${cityInfo.region}.`
})

useHead({
  link: [{ rel: 'canonical', href: `${siteUrl}/uk-sponsors/${cityInfo.slug}/` }]
})
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
    <nav class="text-xs text-zinc-500 flex items-center gap-2">
      <NuxtLink to="/" class="hover:text-emerald-600">Home</NuxtLink>
      <span>/</span>
      <NuxtLink to="/uk-sponsors/" class="hover:text-emerald-600">UK Visa Sponsors</NuxtLink>
      <span>/</span>
      <span class="text-zinc-800 dark:text-zinc-200">{{ cityInfo.name }}</span>
    </nav>

    <header class="space-y-3">
      <div class="inline-flex items-center gap-2 text-xs font-mono px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
        GOV.UK Home Office Register ({{ UK_SPONSORS_META.updatedAt }}) · {{ cityInfo.region }}
      </div>
      <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
        {{ cityInfo.name }} Skilled Worker Visa Sponsors (2026)
      </h1>
      <p class="text-zinc-600 dark:text-zinc-400 max-w-3xl">
        There are <strong class="font-mono text-zinc-900 dark:text-white">{{ cityInfo.totalSponsors.toLocaleString('en-US') }}</strong> Home Office licensed worker sponsors in {{ cityInfo.name }}, including <strong class="font-mono text-emerald-700 dark:text-emerald-400">{{ cityInfo.aRatedCount.toLocaleString('en-US') }}</strong> A-rated organisations and <strong class="font-mono">{{ cityInfo.gbmCount.toLocaleString('en-US') }}</strong> Global Business Mobility sponsors.
      </p>
    </header>

    <!-- KPI Strip + CSV Export CTA -->
    <section class="rounded-2xl border-2 border-emerald-500/40 bg-emerald-500/5 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="space-y-1">
        <div class="text-xs font-mono uppercase font-bold text-emerald-700 dark:text-emerald-400">
          Target {{ cityInfo.name }} Job Applications Faster
        </div>
        <h2 class="text-lg font-bold text-zinc-900 dark:text-white">
          Export Verified {{ cityInfo.name }} A-Rated Sponsors as Excel CSV
        </h2>
        <p class="text-xs text-zinc-600 dark:text-zinc-400">
          Includes Sponsor Scores (0–100), A-rating status, Skilled Worker & Global Business Mobility routes.
        </p>
      </div>
      <div class="flex flex-col sm:flex-row gap-2.5 shrink-0">
        <NuxtLink
          :to="`/sponsors/?dataset=uk&city=${cityInfo.slug}`"
          class="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm text-center"
        >
          Export {{ cityInfo.name }} CSV ($19.90) →
        </NuxtLink>
        <NuxtLink
          to="/compare/london-vs-dubai/"
          class="px-4 py-3 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-center hover:border-emerald-500"
        >
          Compare UK Take-Home Pay
        </NuxtLink>
      </div>
    </section>

    <!-- Searchable Top Preview -->
    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
      <div class="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
        <h2 class="font-bold text-base text-zinc-900 dark:text-white">
          Top Featured A-Rated Sponsors in {{ cityInfo.name }} (Showing {{ preview.length }} of {{ matches.length.toLocaleString('en-US') }})
        </h2>
        <input
          v-model="search"
          type="text"
          :placeholder="`Filter ${cityInfo.name} employers...`"
          class="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 text-sm w-full sm:w-64"
        >
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-zinc-50 dark:bg-zinc-950 text-xs uppercase text-zinc-500">
            <tr>
              <th class="text-left px-5 py-3">Organisation Name</th>
              <th class="text-center px-3 py-3">Score</th>
              <th class="text-left px-3 py-3">Town</th>
              <th class="text-left px-5 py-3">Licensed Routes</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
            <tr v-for="(s, idx) in preview" :key="idx" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
              <td class="px-5 py-2.5 font-semibold text-zinc-900 dark:text-white">{{ s.name }}</td>
              <td class="px-3 py-2.5 text-center font-mono">
                <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">{{ s.sponsorScore }}</span>
              </td>
              <td class="px-3 py-2.5 text-xs text-zinc-500">{{ s.town }}</td>
              <td class="px-5 py-2.5 text-xs text-zinc-600 dark:text-zinc-400">{{ s.routes }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="space-y-3">
      <h2 class="font-bold text-base text-zinc-900 dark:text-white">Other Major UK Visa Sponsor Cities</h2>
      <div class="flex flex-wrap gap-2">
        <NuxtLink
          v-for="c in otherCities"
          :key="c.slug"
          :to="`/uk-sponsors/${c.slug}/`"
          class="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs hover:border-emerald-500"
        >
          {{ c.name }} ({{ c.totalSponsors.toLocaleString('en-US') }})
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
