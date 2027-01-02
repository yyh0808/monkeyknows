<script setup lang="ts">
import changesRaw from '#shared/data/uk-sponsor-changes.json'

const siteUrl = 'https://citynetpay.com'
const search = ref('')

const bRatedAll = (changesRaw.bRatedWatchlist as Array<[string, string, string, string]>).map(r => ({
  name: r[0],
  town: r[1],
  rating: r[2],
  routes: r[3]
}))

const eliteAll = (changesRaw.multiRouteElite as Array<[string, string, number, number, string]>).map(r => ({
  name: r[0],
  town: r[1],
  routeCount: r[2],
  score: r[3],
  routes: r[4]
}))

const filteredBRated = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return bRatedAll.slice(0, 40)
  return bRatedAll.filter(x => x.name.toLowerCase().includes(q) || x.town.toLowerCase().includes(q)).slice(0, 60)
})

useSeoMeta({
  title: `UK Sponsor Licence Risk Watchlist & Weekly Changes (${changesRaw.snapshotDate}): ${changesRaw.bRatedCount} B-Rated Companies`,
  description: `Official GOV.UK Home Office sponsor monitoring (${changesRaw.totalSponsors.toLocaleString('en-US')} total companies): check the ${changesRaw.bRatedCount} B-rated / restricted sponsors to avoid, plus top multi-route UK employers.`,
  ogTitle: 'UK Visa Sponsor Risk Watchlist & Weekly Register Diff | CityNetPay',
  ogDescription: 'Avoid applying to B-rated restricted UK sponsors. Track weekly Home Office licence additions, downgrades & multi-route elite employers.'
})

useHead({
  link: [{ rel: 'canonical', href: `${siteUrl}/uk-sponsors/changes/` }]
})
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
    <nav class="text-xs text-zinc-500 flex items-center gap-2">
      <NuxtLink to="/" class="hover:text-emerald-600">Home</NuxtLink>
      <span>/</span>
      <NuxtLink to="/uk-sponsors/" class="hover:text-emerald-600">UK Visa Sponsors</NuxtLink>
      <span>/</span>
      <span class="text-zinc-800 dark:text-zinc-200">Weekly Changes & Risk Watchlist</span>
    </nav>

    <header class="space-y-3">
      <div class="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider px-3 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
        GOV.UK Register Snapshot: {{ changesRaw.snapshotDate }} · Weekly Automated Diff Radar
      </div>
      <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
        UK Sponsor Licence Risk Watchlist & Weekly Changes (2026)
      </h1>
      <p class="text-zinc-600 dark:text-zinc-400 max-w-3xl">
        Before investing weeks interviewing for a UK Skilled Worker role, verify that the employer is <strong>A-rated</strong>. Below is the live Home Office breakdown across <strong class="font-mono text-zinc-900 dark:text-white">{{ changesRaw.totalSponsors.toLocaleString('en-US') }}</strong> UK organisations—including <strong class="font-mono text-amber-700 dark:text-amber-400">{{ changesRaw.bRatedCount }}</strong> restricted B-rated companies currently on a sponsorship action plan.
      </p>
    </header>

    <!-- KPI Cards -->
    <section class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
        <div class="text-xs text-zinc-500">Total Licensed UK Orgs</div>
        <div class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-white mt-1">{{ changesRaw.totalSponsors.toLocaleString('en-US') }}</div>
      </div>
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
        <div class="text-xs text-zinc-500">Active A-Rated Sponsors</div>
        <div class="text-2xl font-extrabold font-mono text-emerald-700 dark:text-emerald-400 mt-1">{{ changesRaw.aRatedCount.toLocaleString('en-US') }}</div>
      </div>
      <div class="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4">
        <div class="text-xs text-amber-700 dark:text-amber-400 font-semibold">B-Rated Risk Watchlist</div>
        <div class="text-2xl font-extrabold font-mono text-amber-700 dark:text-amber-400 mt-1">{{ changesRaw.bRatedCount }}</div>
      </div>
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
        <div class="text-xs text-zinc-500">Global Business Mobility</div>
        <div class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-white mt-1">{{ changesRaw.gbmCount.toLocaleString('en-US') }}</div>
      </div>
    </section>

    <!-- B-Rated Risk Watchlist Table -->
    <section class="rounded-2xl border border-amber-500/30 bg-white dark:bg-zinc-900 overflow-hidden">
      <div class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-bold text-lg text-zinc-900 dark:text-white">
            UK B-Rated / Restricted Sponsors Watchlist ({{ changesRaw.bRatedCount }} Companies)
          </h2>
          <p class="text-xs text-zinc-500">B-rated sponsors cannot assign new Certificates of Sponsorship to new overseas hires until restored to A-rating.</p>
        </div>
        <input
          v-model="search"
          type="text"
          placeholder="Check a company name or town..."
          class="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 text-sm w-full sm:w-64"
        >
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-zinc-50 dark:bg-zinc-950 text-xs uppercase text-zinc-500">
            <tr>
              <th class="text-left px-5 py-3">Organisation Name</th>
              <th class="text-left px-4 py-3">Town / City</th>
              <th class="text-left px-4 py-3">Current Status</th>
              <th class="text-left px-5 py-3">Affected Route</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
            <tr v-for="(item, idx) in filteredBRated" :key="idx" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
              <td class="px-5 py-2.5 font-semibold text-zinc-900 dark:text-white">{{ item.name }}</td>
              <td class="px-4 py-2.5 text-xs text-zinc-500">{{ item.town }}</td>
              <td class="px-4 py-2.5 text-xs font-mono text-amber-700 dark:text-amber-400">{{ item.rating }}</td>
              <td class="px-5 py-2.5 text-xs text-zinc-600 dark:text-zinc-400">{{ item.routes }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Multi-Route Elite Sponsors -->
    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
      <div class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-bold text-lg text-zinc-900 dark:text-white">
          Top Multi-Route A-Rated UK Sponsors (4+ Active Visa Routes)
        </h2>
        <NuxtLink to="/sponsors/?dataset=uk" class="text-xs font-semibold text-emerald-600 hover:underline">
          Export Clean A-Rated CSV ($19.90) →
        </NuxtLink>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-zinc-50 dark:bg-zinc-950 text-xs uppercase text-zinc-500">
            <tr>
              <th class="text-left px-5 py-3">Organisation Name</th>
              <th class="text-left px-4 py-3">Town</th>
              <th class="text-center px-3 py-3">Routes</th>
              <th class="text-center px-3 py-3">Score</th>
              <th class="text-left px-5 py-3">Licensed Visa Routes</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
            <tr v-for="(item, idx) in eliteAll.slice(0, 25)" :key="idx">
              <td class="px-5 py-2.5 font-semibold text-zinc-900 dark:text-white">{{ item.name }}</td>
              <td class="px-4 py-2.5 text-xs text-zinc-500">{{ item.town }}</td>
              <td class="px-3 py-2.5 text-center font-mono font-bold">{{ item.routeCount }}</td>
              <td class="px-3 py-2.5 text-center font-mono text-emerald-700 dark:text-emerald-400 font-bold">{{ item.score }}</td>
              <td class="px-5 py-2.5 text-xs text-zinc-600 dark:text-zinc-400">{{ item.routes }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <CommonWeeklyAlertBox
      source-page="/uk-sponsors/changes/"
      default-focus="uk-sponsors"
      heading="Get Newly Licensed UK Sponsors Every Monday"
      subtitle="Our Home Office diff engine scans all 126,737+ UK licences every week and emails you freshly approved Skilled Worker sponsors before job boards pick them up."
    />
  </div>
</template>
