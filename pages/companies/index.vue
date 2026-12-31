<script setup lang="ts">
import { formatMoney } from '#shared/engine/compare'
import { COMPANIES, COMPANY_DATASET_META } from '#shared/engine/companies'

const config = useRuntimeConfig()
const search = ref('')
const stateFilter = ref('ALL')
const visibleLimit = ref(60)

const stateOptions = ['ALL', 'CA', 'WA', 'NY', 'TX', 'MA', 'IL', 'NJ', 'FL']

const filteredCompanies = computed(() => {
  const q = search.value.trim().toLowerCase()
  return COMPANIES.filter(c => {
    const matchState = stateFilter.value === 'ALL' || c.topState === stateFilter.value || c.hqState === stateFilter.value
    const matchQuery = !q || c.name.toLowerCase().includes(q) || c.topRole.toLowerCase().includes(q) || c.slug.includes(q)
    return matchState && matchQuery
  })
})

const displayedCompanies = computed(() => filteredCompanies.value.slice(0, visibleLimit.value))

watch([search, stateFilter], () => {
  visibleLimit.value = 60
})

useSeoMeta({
  title: 'Top 2,500 US Tech & Finance H-1B Salaries After Tax (FY2024–2026 DOL Data)',
  description: `Search official US DOL OFLC FY2024–2026 H-1B & PERM certified base salaries across 2,500 US employers (OpenAI, Anthropic, NVIDIA, Stripe, Google, Meta, Databricks, Goldman Sachs) with exact 2026 after-tax math across 8 US hubs.`
})

useHead({
  link: [{ rel: 'canonical', href: `${config.public.siteUrl}/companies/` }]
})
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
    <header class="space-y-3 max-w-4xl">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
        US DOL OFLC Public Data · {{ COMPANY_DATASET_META.featuredCount.toLocaleString('en-US') }} Featured Employers ({{ COMPANY_DATASET_META.warehouseTotalEmployers.toLocaleString('en-US') }} Indexed) · {{ COMPANY_DATASET_META.fiscalYears }}
      </div>
      <h1 class="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-white">
        Top 2,500 US Employers: Official H-1B Base Salaries After 2026 Taxes
      </h1>
      <p class="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
        Search any of 2,500 verified US tech, AI, quant, finance, and consulting employers to grade your offer against official Department of Labor LCA filings and compare exact 2026 after-tax net savings across 8 US hubs.
      </p>
    </header>

    <!-- Search & State Filter -->
    <div class="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
      <input
        v-model="search"
        type="search"
        placeholder="Search 2,500 employers (e.g. OpenAI, Anthropic, Stripe, Nvidia, Databricks, Citadel)..."
        class="w-full sm:max-w-lg rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2.5 text-sm text-zinc-900 dark:text-white"
      >
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="st in stateOptions"
          :key="st"
          type="button"
          class="px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors"
          :class="stateFilter === st
            ? 'bg-emerald-600 text-white border-emerald-600'
            : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-emerald-500'"
          @click="stateFilter = st"
        >
          {{ st }}
        </button>
      </div>
    </div>

    <div class="text-xs font-mono text-zinc-500">
      Showing {{ displayedCompanies.length.toLocaleString('en-US') }} of {{ filteredCompanies.length.toLocaleString('en-US') }} matching employers
    </div>

    <!-- Directory Table -->
    <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr class="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-500">
              <th class="py-3 px-4 font-medium">Company</th>
              <th class="py-3 px-4 font-medium">Top Certified Role</th>
              <th class="py-3 px-4 font-medium">Official Median Base</th>
              <th class="py-3 px-4 font-medium">P25 – P75 Range</th>
              <th class="py-3 px-4 font-medium">LCA Filings</th>
              <th class="py-3 px-4 font-medium">PERM</th>
              <th class="py-3 px-4 font-medium">Offer Grader</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            <tr
              v-for="c in displayedCompanies"
              :key="c.slug"
              class="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30"
            >
              <td class="py-3 px-4 whitespace-nowrap">
                <NuxtLink :to="`/company/${c.slug}/`" class="font-semibold text-zinc-900 dark:text-white hover:text-emerald-600">
                  {{ c.name }}
                </NuxtLink>
                <span class="ml-1.5 text-[11px] font-mono text-zinc-400">{{ c.topState }}</span>
              </td>
              <td class="py-3 px-4 text-zinc-600 dark:text-zinc-300 max-w-xs truncate">{{ c.topRole }}</td>
              <td class="py-3 px-4 font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                {{ formatMoney(c.medianUsd, 'USD') }}
              </td>
              <td class="py-3 px-4 font-mono text-zinc-500 whitespace-nowrap">
                {{ formatMoney(c.p25Usd, 'USD') }} – {{ formatMoney(c.p75Usd, 'USD') }}
              </td>
              <td class="py-3 px-4 font-mono">{{ c.lcaTotal.toLocaleString('en-US') }}</td>
              <td class="py-3 px-4 font-mono text-zinc-500">{{ c.permTotal.toLocaleString('en-US') }}</td>
              <td class="py-3 px-4 whitespace-nowrap">
                <NuxtLink :to="`/company/${c.slug}/`" class="text-xs font-semibold text-emerald-600 hover:underline">
                  Grade Offer →
                </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="displayedCompanies.length < filteredCompanies.length" class="text-center">
      <UButton color="gray" variant="outline" @click="visibleLimit += 100">
        Load 100 More Employers ({{ (filteredCompanies.length - displayedCompanies.length).toLocaleString('en-US') }} remaining)
      </UButton>
    </div>

    <p class="text-xs text-zinc-500 leading-relaxed">
      {{ COMPANY_DATASET_META.source }}
    </p>
  </div>
</template>
