<script setup lang="ts">
import { COMPANY_DATASET_META, filterUsSponsors } from '#shared/engine/companies'
import { UK_SPONSORS_META, UK_SPONSOR_CITIES, filterUkSponsors } from '#shared/engine/uk-sponsors'

const route = useRoute()
const config = useRuntimeConfig()
const siteUrl = 'https://citynetpay.com'
const apiUrl = String(config.public.workerApiUrl || 'https://api.citynetpay.com').replace(/\/$/, '')

const dataset = ref<'us' | 'uk'>(String(route.query.dataset || 'us').toLowerCase() === 'uk' ? 'uk' : 'us')
const q = ref(String(route.query.q || ''))
const state = ref(String(route.query.state || 'ALL').toUpperCase())
const city = ref(String(route.query.city || 'all').toLowerCase())
const minSalary = ref<number>(Number(route.query.minSalary || 0) || 0)
const minScore = ref<number>(Number(route.query.minScore || 0) || 0)
const permOnly = ref(route.query.permOnly === '1')
const gbmOnly = ref(route.query.gbmOnly === '1')
const ukWaiverAccepted = ref(false)
const checkoutLoading = ref<null | 'csv_export' | 'api_pro'>(null)
const checkoutError = ref('')

// Verified Stripe return state
const verifiedSession = ref<{
  paid: boolean
  tier: string
  sessionId: string
  unlimited: boolean
  csvDownloadable: boolean
  customerEmail?: string | null
} | null>(null)
const verifyingSession = ref(false)
const verifyError = ref('')
const verifyRetryable = ref(false)

const usStates = ['ALL', 'CA', 'TX', 'WA', 'NY', 'NJ', 'IL', 'MA', 'VA', 'GA', 'NC', 'PA', 'FL', 'MI', 'OH', 'CO', 'AZ', 'MD', 'MN', 'CT', 'OR']

const usMatches = computed(() =>
  filterUsSponsors({
    q: q.value,
    state: state.value,
    minSalary: minSalary.value,
    permOnly: permOnly.value,
    minScore: minScore.value
  })
)

const ukMatches = computed(() =>
  filterUkSponsors({
    q: q.value,
    citySlug: city.value,
    gbmOnly: gbmOnly.value,
    minScore: minScore.value
  })
)

const matchedCount = computed(() => dataset.value === 'us' ? usMatches.value.length : ukMatches.value.length)
const lockedCount = computed(() => Math.max(0, matchedCount.value - 12))
const usPreview = computed(() => usMatches.value.slice(0, 12))
const usBlurred = computed(() => usMatches.value.slice(12, 17))
const ukPreview = computed(() => ukMatches.value.slice(0, 12))
const ukBlurred = computed(() => ukMatches.value.slice(12, 17))

const fmtUsd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

const downloadCsvHref = computed(() => {
  if (!verifiedSession.value?.sessionId) return '#'
  const params = new URLSearchParams({
    session_id: verifiedSession.value.sessionId,
    dataset: dataset.value,
    state: state.value,
    city: city.value,
    minSalary: String(minSalary.value),
    minScore: String(minScore.value),
    permOnly: permOnly.value ? '1' : '0',
    gbmOnly: gbmOnly.value ? '1' : '0',
    q: q.value
  })
  return `${apiUrl}/api/v1/exports/csv?${params.toString()}`
})

function trackEvent(eventName: string, params: Record<string, unknown>) {
  if (import.meta.client) {
    const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag
    if (typeof gtag === 'function') {
      gtag('event', eventName, params)
    }
  }
}

async function startStripeExportCheckout(tier: 'csv_export' | 'api_pro') {
  checkoutError.value = ''
  if (tier === 'csv_export' && matchedCount.value === 0) {
    checkoutError.value = '0 employers match your current filters. Broaden your filters above before exporting CSV.'
    return
  }
  if (!ukWaiverAccepted.value) {
    checkoutError.value = 'Please tick the UK digital content delivery consent box above before proceeding to checkout.'
    if (typeof document !== 'undefined') {
      document.getElementById('sponsors-consent-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    return
  }
  checkoutLoading.value = tier
  trackEvent('begin_checkout', {
    currency: 'USD',
    value: tier === 'api_pro' ? 29.0 : 19.9,
    tier,
    dataset: dataset.value,
    matched_rows: matchedCount.value
  })
  try {
    const res = await fetch(`${apiUrl}/api/v1/checkout/dossier`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tier,
        dataset: dataset.value,
        state: state.value,
        city: city.value,
        minSalary: minSalary.value,
        minScore: minScore.value,
        permOnly: permOnly.value,
        gbmOnly: gbmOnly.value,
        q: q.value
      })
    })
    const data = await res.json() as { url?: string; error?: string; message?: string }
    if (!res.ok || !data.url) {
      checkoutError.value = data.message || data.error || 'Could not start Stripe Checkout.'
      return
    }
    window.location.href = data.url
  } catch (err: any) {
    checkoutError.value = err?.message || 'Network error starting checkout.'
  } finally {
    checkoutLoading.value = null
  }
}

async function verifySponsorSession(sid: string, isFreshRedirect: boolean) {
  verifyingSession.value = true
  verifyError.value = ''
  verifyRetryable.value = false
  const fetchVerify = async () => {
    const res = await fetch(`${apiUrl}/api/v1/checkout/verify?session_id=${encodeURIComponent(sid)}`)
    return await res.json() as any
  }
  try {
    let data = await fetchVerify()
    if (!data?.paid && isFreshRedirect) {
      await new Promise(resolve => setTimeout(resolve, 2000))
      data = await fetchVerify()
    }
    if (data?.paid && data?.csvDownloadable) {
      verifiedSession.value = {
        paid: true,
        tier: data.tier || 'csv_export',
        sessionId: sid,
        unlimited: Boolean(data.unlimited),
        csvDownloadable: true,
        customerEmail: data.customerEmail
      }
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('cnp_csv_session_id', sid)
        if (data.unlimited) {
          window.localStorage.setItem('cnp_unlimited_session_id', sid)
        }
      }
      // Restore exact paid filter criteria on fresh redirect so UI table matches downloaded CSV 1:1
      if (isFreshRedirect && data.params) {
        if (data.params.dataset === 'uk' || data.params.dataset === 'us') dataset.value = data.params.dataset
        if (data.params.state) state.value = data.params.state
        if (data.params.city) city.value = data.params.city
        if (data.params.minSalary !== undefined) minSalary.value = Number(data.params.minSalary) || 0
        if (data.params.minScore !== undefined) minScore.value = Number(data.params.minScore) || 0
        permOnly.value = data.params.permOnly === '1'
        gbmOnly.value = data.params.gbmOnly === '1'
        if (data.params.q !== undefined) q.value = data.params.q
        trackEvent('purchase', {
          transaction_id: sid,
          currency: 'USD',
          value: (data.amountTotal || 1990) / 100,
          tier: data.tier || 'csv_export'
        })
      }
    } else if (!isFreshRedirect && typeof window !== 'undefined') {
      if (window.localStorage.getItem('cnp_csv_session_id') === sid) window.localStorage.removeItem('cnp_csv_session_id')
    } else if (isFreshRedirect) {
      verifyRetryable.value = true
      verifyError.value = 'Stripe payment is still finalizing. Click Retry Verification or contact contact@citynetpay.com with your receipt.'
    }
  } catch {
    if (isFreshRedirect) {
      verifyRetryable.value = true
      verifyError.value = 'Network hiccup while verifying Stripe payment. Click Retry Verification or contact contact@citynetpay.com.'
    }
  } finally {
    verifyingSession.value = false
  }
}

onMounted(async () => {
  const querySid = String(route.query.session_id || '').trim()
  const savedUnlimited = typeof window !== 'undefined' ? (window.localStorage.getItem('cnp_unlimited_session_id') || '') : ''
  const savedCsv = typeof window !== 'undefined' ? (window.localStorage.getItem('cnp_csv_session_id') || '') : ''
  const sid = querySid || savedUnlimited || savedCsv
  if (sid && /^cs_(test|live)_[a-zA-Z0-9]+$/.test(sid)) {
    await verifySponsorSession(sid, Boolean(querySid))
  }
})

useSeoMeta({
  title: 'US H-1B & UK Skilled Worker Visa Sponsor Database (2026) — Filter & Export CSV',
  description: 'Filter 5,000 top US DOL H-1B/PERM employers (scored from 150,001 records) and 3,410 A-rated UK Home Office Skilled Worker sponsors (from 126,737 records). Export clean Excel CSV lead lists instantly.',
  ogTitle: 'Global Visa Sponsor Database & CSV Lead-List Builder | CityNetPay',
  ogDescription: 'Instant filtering by state/city, DOL median salary, Green Card PERM history, and Sponsor Score — download clean Excel CSV lists.'
})

useHead({
  link: [{ rel: 'canonical', href: `${siteUrl}/sponsors/` }]
})
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
    <!-- Hero -->
    <header class="space-y-3">
      <div class="inline-flex flex-wrap items-center gap-2 text-xs font-mono px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
        276,738 Verified US & UK Visa Sponsors in Warehouse · 8,410 Instant-Filter Edge Records
      </div>
      <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
        US H-1B & UK Skilled Worker Sponsor Lead-List Builder
      </h1>
      <p class="text-zinc-600 dark:text-zinc-400 max-w-3xl">
        Stop spending 3 days cleaning raw US DOL spreadsheets or GOV.UK registers. Filter verified visa-sponsoring employers by location, official DOL salary bands, Green Card PERM history, and Sponsor Score—preview the top 12 free, or download your exact filtered Excel-ready CSV lead list in 1 click.
      </p>
    </header>

    <!-- Paid Success Download Banner -->
    <section
      v-if="verifiedSession?.paid"
      class="rounded-2xl border-2 border-emerald-500 bg-emerald-500/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div class="space-y-1">
        <div class="text-xs font-mono uppercase font-bold text-emerald-700 dark:text-emerald-400">
          Payment Verified · {{ verifiedSession.unlimited ? 'Pro Unlimited Export Active' : 'CSV Export Unlocked' }}
        </div>
        <h2 class="text-xl font-bold text-zinc-900 dark:text-white">
          Your Excel-Ready CSV File Is Ready to Download
        </h2>
        <p class="text-xs text-zinc-600 dark:text-zinc-400">
          Session <code class="font-mono">{{ verifiedSession.sessionId.slice(0, 18) }}...</code> verified live with Stripe. UTF-8 BOM encoded for instant Excel & Google Sheets import.
        </p>
      </div>
      <a
        :href="downloadCsvHref"
        class="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shrink-0"
      >
        Download Verified CSV Now →
      </a>
    </section>

    <div v-if="verifyingSession" class="text-sm text-emerald-600 font-mono">
      Verifying Stripe checkout session...
    </div>

    <div v-if="verifyError" class="rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 p-4 text-sm text-rose-700 dark:text-rose-300 flex flex-wrap items-center justify-between gap-3">
      <span>{{ verifyError }}</span>
      <button
        v-if="verifyRetryable && route.query.session_id"
        type="button"
        class="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
        @click="verifySponsorSession(String(route.query.session_id), true)"
      >
        Retry Verification
      </button>
    </div>

    <!-- Dataset Switcher + Filters -->
    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="inline-flex rounded-xl bg-zinc-100 dark:bg-zinc-950 p-1 border border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            class="px-4 py-2 rounded-lg text-sm font-semibold transition"
            :class="dataset === 'us' ? 'bg-emerald-600 text-white shadow-sm' : 'text-zinc-600 dark:text-zinc-400'"
            @click="dataset = 'us'"
          >
            US H-1B & PERM ({{ COMPANY_DATASET_META.featuredCount.toLocaleString('en-US') }} Scored)
          </button>
          <button
            type="button"
            class="px-4 py-2 rounded-lg text-sm font-semibold transition"
            :class="dataset === 'uk' ? 'bg-emerald-600 text-white shadow-sm' : 'text-zinc-600 dark:text-zinc-400'"
            @click="dataset = 'uk'"
          >
            UK Skilled Worker ({{ UK_SPONSORS_META.featuredCount.toLocaleString('en-US') }} A-Rated)
          </button>
        </div>
        <div class="text-sm font-mono font-bold text-emerald-700 dark:text-emerald-400">
          {{ matchedCount.toLocaleString('en-US') }} employers matched
        </div>
      </div>

      <!-- US Filters -->
      <div v-if="dataset === 'us'" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input
          v-model="q"
          type="text"
          placeholder="Search company or job role (e.g. AI, Engineer)..."
          class="lg:col-span-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
        >
        <select v-model="state" class="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm">
          <option v-for="st in usStates" :key="st" :value="st">{{ st === 'ALL' ? 'All US States' : `State: ${st}` }}</option>
        </select>
        <select v-model.number="minSalary" class="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm">
          <option :value="0">Any DOL Median</option>
          <option :value="100000">$100,000+ Median</option>
          <option :value="130000">$130,000+ Median</option>
          <option :value="160000">$160,000+ Median</option>
          <option :value="200000">$200,000+ Median</option>
        </select>
        <select v-model.number="minScore" class="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm">
          <option :value="0">Any Sponsor Score</option>
          <option :value="70">Score 70+ (Active)</option>
          <option :value="80">Score 80+ (Strong)</option>
          <option :value="85">Score 85+ (Elite)</option>
        </select>
        <label class="inline-flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 lg:col-span-2 cursor-pointer">
          <input v-model="permOnly" type="checkbox" class="rounded border-zinc-400 text-emerald-600">
          Only employers with certified US Green Card (PERM) history
        </label>
      </div>

      <!-- UK Filters -->
      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input
          v-model="q"
          type="text"
          placeholder="Search UK sponsor (e.g. Bank, Tech, Bio, AI)..."
          class="lg:col-span-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
        >
        <select v-model="city" class="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm">
          <option value="all">All 15 Major UK Cities</option>
          <option v-for="c in UK_SPONSOR_CITIES" :key="c.slug" :value="c.slug">
            {{ c.name }} ({{ c.totalSponsors.toLocaleString('en-US') }} total in DB)
          </option>
        </select>
        <label class="inline-flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
          <input v-model="gbmOnly" type="checkbox" class="rounded border-zinc-400 text-emerald-600">
          Global Business Mobility (GBM) route too
        </label>
      </div>
    </section>

    <!-- Results Table (12 Free Preview + Blurred Locked Paywall) -->
    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
      <div class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-bold text-base text-zinc-900 dark:text-white">
          Free Preview (Top 12 of {{ matchedCount.toLocaleString('en-US') }} Matched Employers)
        </h2>
        <span class="text-xs font-mono text-zinc-500">
          {{ dataset === 'us' ? 'Source: US DOL OFLC FY24–FY26' : `Source: GOV.UK Home Office (${UK_SPONSORS_META.updatedAt})` }}
        </span>
      </div>

      <!-- US Table -->
      <div v-if="dataset === 'us'" class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-zinc-50 dark:bg-zinc-950 text-xs uppercase text-zinc-500">
            <tr>
              <th class="text-left px-4 py-3">Employer</th>
              <th class="text-center px-3 py-3">Score</th>
              <th class="text-left px-3 py-3">State</th>
              <th class="text-left px-3 py-3">Top Sponsored Role</th>
              <th class="text-right px-3 py-3">H-1B Filings</th>
              <th class="text-right px-3 py-3">PERM GC</th>
              <th class="text-right px-4 py-3">DOL Median Base</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
            <tr v-for="c in usPreview" :key="c.slug" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
              <td class="px-4 py-2.5 font-semibold">
                <NuxtLink :to="`/company/${c.slug}/`" class="text-zinc-900 dark:text-white hover:text-emerald-600">
                  {{ c.name }}
                </NuxtLink>
              </td>
              <td class="px-3 py-2.5 text-center font-mono">
                <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                  {{ c.sponsorScore }}
                </span>
              </td>
              <td class="px-3 py-2.5 font-mono text-xs text-zinc-500">{{ c.topState }}</td>
              <td class="px-3 py-2.5 text-xs text-zinc-600 dark:text-zinc-400 max-w-xs truncate">{{ c.topRole }}</td>
              <td class="px-3 py-2.5 text-right font-mono">{{ c.lcaTotal.toLocaleString('en-US') }}</td>
              <td class="px-3 py-2.5 text-right font-mono text-emerald-700 dark:text-emerald-400">{{ c.permTotal.toLocaleString('en-US') }}</td>
              <td class="px-4 py-2.5 text-right font-mono font-bold">{{ fmtUsd(c.medianUsd) }}</td>
            </tr>
            <tr v-for="(c, i) in usBlurred" :key="`blur-us-${i}`" class="select-none blur-[5px] opacity-60 pointer-events-none">
              <td class="px-4 py-2.5 font-semibold">{{ c.name.slice(0, 4) }}•••••••••• LLC</td>
              <td class="px-3 py-2.5 text-center font-mono">{{ c.sponsorScore }}</td>
              <td class="px-3 py-2.5 font-mono text-xs">{{ c.topState }}</td>
              <td class="px-3 py-2.5 text-xs">Senior Software / Staff Role</td>
              <td class="px-3 py-2.5 text-right font-mono">{{ c.lcaTotal }}</td>
              <td class="px-3 py-2.5 text-right font-mono">{{ c.permTotal }}</td>
              <td class="px-4 py-2.5 text-right font-mono font-bold">{{ fmtUsd(c.medianUsd) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- UK Table -->
      <div v-else class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-zinc-50 dark:bg-zinc-950 text-xs uppercase text-zinc-500">
            <tr>
              <th class="text-left px-4 py-3">Organisation Name (GOV.UK)</th>
              <th class="text-center px-3 py-3">Score</th>
              <th class="text-left px-3 py-3">Town / City</th>
              <th class="text-left px-3 py-3">Rating</th>
              <th class="text-left px-4 py-3">Licensed Immigration Routes</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
            <tr v-for="(s, idx) in ukPreview" :key="`uk-${idx}`" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
              <td class="px-4 py-2.5 font-semibold text-zinc-900 dark:text-white">{{ s.name }}</td>
              <td class="px-3 py-2.5 text-center font-mono">
                <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                  {{ s.sponsorScore }}
                </span>
              </td>
              <td class="px-3 py-2.5 text-xs text-zinc-600 dark:text-zinc-400">{{ s.town }}</td>
              <td class="px-3 py-2.5 text-xs font-mono text-emerald-700 dark:text-emerald-400">A-Rated</td>
              <td class="px-4 py-2.5 text-xs text-zinc-600 dark:text-zinc-400">{{ s.routes }}</td>
            </tr>
            <tr v-for="(s, i) in ukBlurred" :key="`blur-uk-${i}`" class="select-none blur-[5px] opacity-60 pointer-events-none">
              <td class="px-4 py-2.5 font-semibold">{{ s.name.slice(0, 4) }}•••••••• Limited</td>
              <td class="px-3 py-2.5 text-center font-mono">{{ s.sponsorScore }}</td>
              <td class="px-3 py-2.5 text-xs">{{ s.town }}</td>
              <td class="px-3 py-2.5 text-xs">A-Rated</td>
              <td class="px-4 py-2.5 text-xs">Skilled Worker, Global Business Mobility</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Paywall Conversion Box -->
      <div class="p-6 sm:p-8 bg-gradient-to-br from-emerald-500/10 via-zinc-50 to-sky-500/10 dark:from-emerald-950/40 dark:via-zinc-900 dark:to-sky-950/30 border-t border-zinc-200 dark:border-zinc-800 space-y-5">
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div class="space-y-2">
            <div class="text-xs font-mono uppercase tracking-wider font-bold text-emerald-700 dark:text-emerald-400">
              {{ lockedCount > 0 ? `+${lockedCount.toLocaleString('en-US')} More Verified Rows Ready for Instant Download` : `${matchedCount.toLocaleString('en-US')} Verified Rows Ready for Instant Download` }}
            </div>
            <h3 class="text-2xl font-extrabold text-zinc-900 dark:text-white">
              Unlock Full Filtered CSV Lead List ({{ matchedCount.toLocaleString('en-US') }} Employers)
            </h3>
            <ul class="text-sm text-zinc-600 dark:text-zinc-300 space-y-1.5 pt-1">
              <li>✓ Clean UTF-8 Excel & Google Sheets `.csv` generated live after Stripe verification</li>
              <li>✓ Includes Sponsor Score (0–100), Official DOL P25/Median/P75 & Green Card PERM counts (US) or A-Rating & visa routes (UK)</li>
              <li>✓ Direct clickable CityNetPay tax-comparison links for every employer</li>
            </ul>
          </div>

          <div id="sponsors-consent-box" class="space-y-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-5">
            <label class="flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer">
              <input v-model="ukWaiverAccepted" type="checkbox" class="mt-0.5 rounded border-zinc-400 text-emerald-600">
              <span>
                I request immediate digital CSV delivery and agree to the
                <NuxtLink to="/terms/" class="underline text-emerald-600">Terms of Service</NuxtLink>
                and <NuxtLink to="/privacy/" class="underline text-emerald-600">Privacy Policy</NuxtLink>, waiving my UK 14-day statutory cancellation right (CCR 2013 Reg. 37) once unlocked.
              </span>
            </label>

            <div v-if="checkoutError" class="text-xs text-red-600 dark:text-red-400 font-medium">
              {{ checkoutError }}
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                :disabled="checkoutLoading !== null || matchedCount === 0"
                class="w-full px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm shadow-sm transition"
                @click="startStripeExportCheckout('csv_export')"
              >
                {{ checkoutLoading === 'csv_export' ? 'Opening Stripe...' : matchedCount === 0 ? '0 Matches — Broaden Filters' : 'Download CSV — $19.90' }}
              </button>
              <button
                type="button"
                :disabled="checkoutLoading !== null"
                class="w-full px-4 py-3 rounded-xl border-2 border-zinc-900 dark:border-zinc-200 hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-zinc-900 disabled:opacity-60 text-zinc-900 dark:text-white font-bold text-sm transition"
                @click="startStripeExportCheckout('api_pro')"
              >
                {{ checkoutLoading === 'api_pro' ? 'Opening Stripe...' : 'Pro Unlimited & API — $29/mo' }}
              </button>
            </div>
            <p class="text-[11px] text-zinc-500 text-center">
              Secure checkout via Stripe · Instant download · Zero account signup required
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Free Retention Capture for Unconverted Visitors -->
    <CommonWeeklyAlertBox source-page="/sponsors/" :default-focus="dataset === 'uk' ? 'uk-sponsors' : 'us-h1b'" />

    <!-- UK City Quick Links -->
    <section class="space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="font-bold text-lg text-zinc-900 dark:text-white">Explore UK Skilled Worker Sponsors by City (126,737 Total)</h2>
        <NuxtLink to="/uk-sponsors/" class="text-sm text-emerald-600 hover:underline font-medium">All 15 UK Hubs →</NuxtLink>
      </div>
      <div class="flex flex-wrap gap-2">
        <NuxtLink
          v-for="c in UK_SPONSOR_CITIES"
          :key="c.slug"
          :to="`/uk-sponsors/${c.slug}/`"
          class="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs hover:border-emerald-500 font-medium"
        >
          {{ c.name }} ({{ c.totalSponsors.toLocaleString('en-US') }})
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
