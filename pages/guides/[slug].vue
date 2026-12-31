<script setup lang="ts">
import { getCityBySlug } from '#shared/engine/compare'
import { getGuideBySlug, getLocalizedPairLabel, RELOCATION_GUIDES } from '#shared/data/guides'
import { normalizeLocale } from '#shared/i18n/catalog'

const route = useRoute()
const localePath = useLocalePath()
const { locale } = useI18n()
const config = useRuntimeConfig()
const currentLocale = computed(() => normalizeLocale(locale.value))

const guide = computed(() => getGuideBySlug(String(route.params.slug || '')))

if (!guide.value) {
  throw createError({ statusCode: 404, statusMessage: 'Guide not found' })
}

const fromCity = computed(() => getCityBySlug(guide.value!.affiliateFromSlug)!)
const toCity = computed(() => getCityBySlug(guide.value!.affiliateToSlug)!)
const otherGuides = computed(() => RELOCATION_GUIDES.filter(g => g.slug !== guide.value!.slug))

const title = computed(() => guide.value!.titles[currentLocale.value])
const description = computed(() => guide.value!.descriptions[currentLocale.value])
const executiveSummary = computed(() => guide.value!.executiveSummary[currentLocale.value])

const canonicalUrl = computed(() => {
  const prefix = currentLocale.value === 'en' ? '' : `/${currentLocale.value}`
  return `${config.public.siteUrl}${prefix}/guides/${guide.value!.slug}/`
})

useSeoMeta({
  title: () => title.value,
  description: () => description.value,
  ogTitle: () => `${title.value} | CityNetPay`,
  ogDescription: () => description.value,
  ogType: 'article'
})

useHead(() => ({
  link: [{ rel: 'canonical', href: canonicalUrl.value }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: title.value,
        description: description.value,
        datePublished: guide.value!.updatedAt,
        dateModified: guide.value!.updatedAt,
        mainEntityOfPage: canonicalUrl.value,
        author: {
          '@type': 'Organization',
          name: 'CityNetPay Research'
        },
        publisher: {
          '@type': 'Organization',
          name: 'CityNetPay',
          logo: {
            '@type': 'ImageObject',
            url: `${config.public.siteUrl}/icon-512.png`
          }
        }
      })
    }
  ]
}))
</script>

<template>
  <article v-if="guide" class="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10">
    <!-- Breadcrumb & Header -->
    <header class="space-y-4">
      <nav class="flex items-center gap-2 text-xs text-zinc-500">
        <NuxtLink :to="localePath('/')" class="hover:text-emerald-600">CityNetPay</NuxtLink>
        <span>/</span>
        <NuxtLink :to="localePath('/guides')" class="hover:text-emerald-600">Guides</NuxtLink>
        <span>/</span>
        <span class="truncate">{{ guide.slug }}</span>
      </nav>

      <div class="flex flex-wrap items-center gap-3 text-xs font-mono text-zinc-500">
        <span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 uppercase">
          {{ guide.category }}
        </span>
        <span>{{ guide.readingMinutes }} min read</span>
        <span>Updated {{ guide.updatedAt }}</span>
      </div>

      <h1 class="text-2xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-white leading-tight">
        {{ title }}
      </h1>

      <div class="rounded-2xl border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 p-5 text-sm sm:text-base text-zinc-800 dark:text-zinc-200 leading-relaxed">
        <strong class="text-emerald-800 dark:text-emerald-300 block text-xs uppercase tracking-wider mb-1">
          Executive Summary
        </strong>
        {{ executiveSummary }}
      </div>
    </header>

    <!-- Editorial Sections + Live Computed Data Tables -->
    <section
      v-for="(sec, idx) in guide.sections"
      :key="idx"
      class="space-y-5"
    >
      <h2 class="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white">
        {{ sec.heading }}
      </h2>

      <p
        v-for="(para, pIdx) in sec.paragraphs"
        :key="pIdx"
        class="text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed"
      >
        {{ para }}
      </p>

      <div v-if="sec.table" class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
        <div class="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
          {{ sec.table.caption }}
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr class="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-500">
                <th
                  v-for="(h, hIdx) in sec.table.headers"
                  :key="hIdx"
                  class="py-3 px-4 font-medium whitespace-nowrap"
                >
                  {{ h }}
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              <tr
                v-for="(row, rIdx) in sec.table.rows"
                :key="rIdx"
                class="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30"
              >
                <td
                  v-for="(cell, cIdx) in row"
                  :key="cIdx"
                  class="py-2.5 px-4 whitespace-nowrap"
                  :class="cIdx === 0 ? 'font-medium text-zinc-900 dark:text-white' : 'font-mono text-zinc-700 dark:text-zinc-300'"
                >
                  {{ cell }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- High-viewability Mid-Article AdSlot after Section 1 -->
      <CommonAdSlot v-if="idx === 0" slot-key="compare-mid" min-height="250px" />
    </section>

    <!-- Key Takeaways -->
    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-3">
      <h2 class="text-lg font-bold text-zinc-900 dark:text-white">Key Actionable Takeaways</h2>
      <ul class="space-y-2 text-sm text-zinc-700 dark:text-zinc-300 list-disc pl-5 leading-relaxed">
        <li v-for="(item, i) in guide.keyTakeaways" :key="i">{{ item }}</li>
      </ul>
    </section>

    <!-- Direct Interactive Simulator Links -->
    <section class="space-y-4">
      <h2 class="text-lg font-bold text-zinc-900 dark:text-white">Run Your Own Numbers Live</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <NuxtLink
          v-for="pair in guide.featuredPairs"
          :key="`${pair.from}-${pair.to}`"
          :to="localePath(`/compare/${pair.from}-vs-${pair.to}`)"
          class="rounded-xl border border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-3 hover:border-emerald-500 transition-colors text-sm font-semibold text-emerald-900 dark:text-emerald-200"
        >
          {{ getLocalizedPairLabel(pair.from, pair.to, currentLocale) }} →
        </NuxtLink>
      </div>
    </section>

    <!-- Contextual Relocation Affiliate Offers -->
    <CompareRelocationOffers :from-city="fromCity" :to-city="toCity" />

    <!-- More Guides -->
    <section class="space-y-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
      <h2 class="text-lg font-bold text-zinc-900 dark:text-white">More 2026 Data Guides</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <NuxtLink
          v-for="other in otherGuides"
          :key="other.slug"
          :to="localePath(`/guides/${other.slug}`)"
          class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 hover:border-emerald-500 transition-colors"
        >
          <div class="text-xs font-mono text-zinc-400 uppercase mb-1">{{ other.category }}</div>
          <div class="text-sm font-semibold text-zinc-900 dark:text-white leading-snug">
            {{ other.titles[currentLocale] }}
          </div>
        </NuxtLink>
      </div>
    </section>
  </article>
</template>
