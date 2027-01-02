<script setup lang="ts">
const siteUrl = 'https://citynetpay.com'

useSeoMeta({
  title: 'Pricing — Executive Negotiation PDFs, US/UK Visa Sponsor CSV Lists & Pro Data API',
  description: 'Transparent one-time & monthly pricing for CityNetPay: free calculators across 30 cities, $9.90 Negotiation PDF Dossier, $19.90 Verified US H-1B / UK Sponsor CSV Lead Lists, $29/mo Pro Data API & $49/mo Agency White-Label.',
  ogTitle: 'CityNetPay Pricing — Free Calculators, $9.90 Dossier, $19.90 CSV & $29/mo Pro API',
  ogDescription: 'Zero hidden subscriptions on one-time packs. Instant delivery via Stripe.'
})

useHead({
  link: [{ rel: 'canonical', href: `${siteUrl}/pricing/` }]
})
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
    <header class="text-center max-w-3xl mx-auto space-y-3">
      <div class="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
        Transparent Pricing · Instant Digital Delivery · Powered by Stripe
      </div>
      <h1 class="text-3xl sm:text-5xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
        Win a $20,000+ Raise or Visa Offer for Less Than Lunch
      </h1>
      <p class="text-zinc-600 dark:text-zinc-400">
        All core after-tax salary calculators, 100 US occupation rankings, and employer previews stay 100% free. Upgrade only when you need executive PDF reports, bulk Excel CSV sponsor lists, or B2B API/white-label licensing.
      </p>
    </header>

    <!-- 4 Paid Tiers + Free Anchor -->
    <section class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
      <!-- Tier 1: $9.90 Single PDF -->
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 flex flex-col justify-between gap-6">
        <div class="space-y-3">
          <div class="text-xs font-mono uppercase text-zinc-500 font-bold">Single Offer</div>
          <h2 class="text-xl font-bold text-zinc-900 dark:text-white">Negotiation PDF Dossier</h2>
          <div class="flex items-baseline gap-1">
            <span class="text-4xl font-extrabold font-mono text-zinc-900 dark:text-white">$9.90</span>
            <span class="text-xs text-zinc-500">one-time</span>
          </div>
          <p class="text-xs text-zinc-600 dark:text-zinc-400">
            Executive 4-section printable report to attach directly to your counter-offer or HR relocation email.
          </p>
          <ul class="text-xs text-zinc-600 dark:text-zinc-300 space-y-2 pt-2">
            <li>✓ Exact 2026 tax & social security breakdown</li>
            <li>✓ Break-even equivalent salary math</li>
            <li>✓ ±10% FX stress test & 5-year wealth gap</li>
            <li>✓ Ready-to-send negotiation talking points</li>
          </ul>
        </div>
        <NuxtLink to="/dossier/" class="block text-center px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 font-semibold text-sm hover:border-emerald-500">
          Build PDF Dossier →
        </NuxtLink>
      </div>

      <!-- Tier 2: $19.90 CSV Lead List (MOST POPULAR) -->
      <div class="rounded-2xl border-2 border-emerald-500 bg-emerald-500/5 p-6 flex flex-col justify-between gap-6 relative shadow-md">
        <span class="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-mono uppercase font-bold tracking-wider">
          Most Popular · Best ROI
        </span>
        <div class="space-y-3">
          <div class="text-xs font-mono uppercase text-emerald-700 dark:text-emerald-400 font-bold">Job Seekers & Candidates</div>
          <h2 class="text-xl font-bold text-zinc-900 dark:text-white">Visa Sponsor CSV Lead List</h2>
          <div class="flex items-baseline gap-1">
            <span class="text-4xl font-extrabold font-mono text-zinc-900 dark:text-white">$19.90</span>
            <span class="text-xs text-zinc-500">one-time</span>
          </div>
          <p class="text-xs text-zinc-600 dark:text-zinc-400">
            Save 3 days of cleaning government spreadsheets. Export clean Excel CSV lists filtered to your exact state, city, salary & visa route.
          </p>
          <ul class="text-xs text-zinc-700 dark:text-zinc-200 space-y-2 pt-2">
            <li>✓ Up to 5,000 scored US H-1B/PERM employers</li>
            <li>✓ Or 3,410 A-rated UK Skilled Worker sponsors</li>
            <li>✓ Official DOL P25/Median/P75 & PERM counts</li>
            <li>✓ Sponsor Score (0–100) + clickable tax links</li>
          </ul>
        </div>
        <NuxtLink to="/sponsors/" class="block text-center px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm">
          Filter & Export CSV →
        </NuxtLink>
      </div>

      <!-- Tier 3: $29/mo Pro Data API -->
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 flex flex-col justify-between gap-6">
        <div class="space-y-3">
          <div class="text-xs font-mono uppercase text-sky-600 dark:text-sky-400 font-bold">Power Users & Builders</div>
          <h2 class="text-xl font-bold text-zinc-900 dark:text-white">Pro Data & Unlimited Exports</h2>
          <div class="flex items-baseline gap-1">
            <span class="text-4xl font-extrabold font-mono text-zinc-900 dark:text-white">$29</span>
            <span class="text-xs text-zinc-500">/ month</span>
          </div>
          <p class="text-xs text-zinc-600 dark:text-zinc-400">
            For active career switchers, immigration advisors, and developers needing unlimited filtered US/UK sponsor exports.
          </p>
          <ul class="text-xs text-zinc-600 dark:text-zinc-300 space-y-2 pt-2">
            <li>✓ Unlimited US H-1B & UK Sponsor CSV exports</li>
            <li>✓ Full 8-tool MCP & OpenAPI 3.1 access</li>
            <li>✓ Weekly GOV.UK fresh-licence & B-rating diff feed</li>
            <li>✓ Cancel anytime in 1 click</li>
          </ul>
        </div>
        <NuxtLink to="/sponsors/" class="block text-center px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-semibold text-sm">
          Start Pro Subscription →
        </NuxtLink>
      </div>

      <!-- Tier 4: $49/mo Agency White-Label -->
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 flex flex-col justify-between gap-6">
        <div class="space-y-3">
          <div class="text-xs font-mono uppercase text-purple-600 dark:text-purple-400 font-bold">Recruiters & HR Teams</div>
          <h2 class="text-xl font-bold text-zinc-900 dark:text-white">Agency White-Label License</h2>
          <div class="flex items-baseline gap-1">
            <span class="text-4xl font-extrabold font-mono text-zinc-900 dark:text-white">$49</span>
            <span class="text-xs text-zinc-500">/ month</span>
          </div>
          <p class="text-xs text-zinc-600 dark:text-zinc-400">
            Embed a branded global after-tax salary comparator on your agency website and export unlimited candidate dossiers.
          </p>
          <ul class="text-xs text-zinc-600 dark:text-zinc-300 space-y-2 pt-2">
            <li>✓ White-label iframe widget with your brand name</li>
            <li>✓ Unlimited client PDF dossiers & CSV exports</li>
            <li>✓ Commercial client-facing usage rights</li>
            <li>✓ Cancel anytime before renewal</li>
          </ul>
        </div>
        <NuxtLink to="/dossier/" class="block text-center px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 font-semibold text-sm hover:border-emerald-500">
          Activate Agency License →
        </NuxtLink>
      </div>
    </section>

    <!-- Free Retention Capture -->
    <CommonWeeklyAlertBox source-page="/pricing/" default-focus="all" />
  </div>
</template>
