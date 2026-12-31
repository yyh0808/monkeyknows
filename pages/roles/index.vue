<script setup lang="ts">
import { formatMoney } from '#shared/engine/compare'
import { ROLES, ROLE_DATASET_META, getRoleName, rankCitiesForRole } from '#shared/engine/roles'
import { getCityName, normalizeLocale, type SupportedLocale } from '#shared/i18n/catalog'

const { locale } = useI18n()
const localePath = useLocalePath()
const config = useRuntimeConfig()
const currentLocale = computed(() => normalizeLocale(locale.value))

const HUB_COPY: Record<SupportedLocale, { title: string; subtitle: string; topCitiesLabel: string; cta: string }> = {
  en: {
    title: '2026 Global Salaries by Job Role: 20 Professions Ranked Across 30 Cities',
    subtitle: 'Compare P25, median, P75, and P90 salaries after income tax, social security, and rent across 30 major tech & finance hubs.',
    topCitiesLabel: 'Top Net Savings Cities (Median)',
    cta: 'View All 30 Cities →'
  },
  ja: {
    title: '2026年 職種別・世界30都市 手取り年収＆実質貯蓄ランキング（全20職種）',
    subtitle: '20の専門職についてP25〜P90年収の税引後手取り・都心家賃控除後の月間USD貯蓄額を30都市で比較。',
    topCitiesLabel: '実質貯蓄トップ3都市（中央値）',
    cta: '全30都市ランキングを見る →'
  },
  de: {
    title: 'Globale Gehälter nach Beruf 2026: 20 Berufe in 30 Weltstädten',
    subtitle: 'Vergleichen Sie P25-, Median-, P75- und P90-Gehälter nach Steuern, Sozialabgaben und Miete in 30 Metropolen.',
    topCitiesLabel: 'Top-Städte nach monatlicher Ersparnis',
    cta: 'Alle 30 Städte ansehen →'
  },
  fr: {
    title: 'Salaires Mondiaux par Métier 2026 : 20 Professions dans 30 Villes',
    subtitle: 'Comparez les salaires nets P25 à P90 après impôts, cotisations sociales et loyer dans 30 métropoles.',
    topCitiesLabel: 'Top 3 villes en épargne nette',
    cta: 'Voir les 30 villes →'
  },
  es: {
    title: 'Salarios Globales por Profesión 2026: 20 Puestos en 30 Ciudades',
    subtitle: 'Compara salarios netos P25 a P90 tras impuestos, seguridad social y alquiler en 30 ciudades globales.',
    topCitiesLabel: 'Top 3 ciudades en ahorro mensual',
    cta: 'Ver las 30 ciudades →'
  },
  ko: {
    title: '2026년 직무별 전 세계 30개 도시 연봉·실수령액 순위 (20개 핵심 직무)',
    subtitle: '20개 글로벌 전문 직무의 P25~P90 연봉과 세후 실수령액, 월 실질 저축액을 30개 도시별로 비교합니다.',
    topCitiesLabel: '월 실질 저축액 TOP 3 도시 (중위값)',
    cta: '30개 도시 전체 비교 →'
  },
  zh: {
    title: '2026 全球 20 大高薪职业 × 30 城税后薪资与储蓄力排行榜',
    subtitle: '覆盖软件工程师、AI、产品经理、量化、投行、医生等 20 个核心职业，按 P25/中位数/P75/P90 实时核算 30 城真实税后净储蓄。',
    topCitiesLabel: '中位数月净储蓄 TOP 3 城市',
    cta: '查看全部 30 城榜单 →'
  }
}

const tCopy = computed(() => HUB_COPY[currentLocale.value])

const roleCards = computed(() =>
  ROLES.map(role => {
    const ranked = rankCitiesForRole(role.slug, 'p50')
    return {
      role,
      top3: ranked.slice(0, 3)
    }
  })
)

const canonicalUrl = computed(() => {
  const prefix = currentLocale.value === 'en' ? '' : `/${currentLocale.value}`
  return `${config.public.siteUrl}${prefix}/roles/`
})

useSeoMeta({
  title: () => tCopy.value.title,
  description: () => tCopy.value.subtitle
})

useHead(() => ({
  link: [{ rel: 'canonical', href: canonicalUrl.value }]
}))
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10">
    <header class="space-y-3 max-w-4xl">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
        {{ ROLE_DATASET_META.totalBenchmarks }} Verified Role × City Benchmarks · Updated {{ ROLE_DATASET_META.updatedAt }}
      </div>
      <h1 class="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-white">
        {{ tCopy.title }}
      </h1>
      <p class="text-base text-zinc-600 dark:text-zinc-400">
        {{ tCopy.subtitle }}
      </p>
    </header>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      <NuxtLink
        v-for="item in roleCards"
        :key="item.role.slug"
        :to="localePath(`/role/${item.role.slug}`)"
        class="group rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 hover:border-emerald-500 transition-colors flex flex-col justify-between gap-4"
      >
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
              {{ item.role.category }}
            </span>
            <span class="text-[11px] font-mono text-zinc-400">30 Cities</span>
          </div>

          <h2 class="text-lg font-bold text-zinc-900 dark:text-white group-hover:text-emerald-600 transition-colors">
            {{ getRoleName(item.role, currentLocale) }}
          </h2>

          <div class="space-y-1.5 pt-1">
            <div class="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
              {{ tCopy.topCitiesLabel }}
            </div>
            <div
              v-for="row in item.top3"
              :key="row.city.slug"
              class="flex items-center justify-between text-xs"
            >
              <span class="text-zinc-700 dark:text-zinc-300 font-medium">
                #{{ row.rank }} {{ getCityName(row.city, currentLocale) }}
              </span>
              <span class="font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                {{ formatMoney(row.monthlySavingsUsd, 'USD') }}/mo
              </span>
            </div>
          </div>
        </div>

        <div class="text-xs font-semibold text-emerald-600 dark:text-emerald-400 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          {{ tCopy.cta }}
        </div>
      </NuxtLink>
    </div>
  </div>
</template>
