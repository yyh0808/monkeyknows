<script setup lang="ts">
import { RELOCATION_GUIDES } from '#shared/data/guides'
import { normalizeLocale, type SupportedLocale } from '#shared/i18n/catalog'

const { locale } = useI18n()
const localePath = useLocalePath()
const config = useRuntimeConfig()
const currentLocale = computed(() => normalizeLocale(locale.value))

const HUB_COPY: Record<SupportedLocale, { title: string; subtitle: string; readMore: string; minRead: string }> = {
  en: {
    title: '2026 Global Salary, Tax Trap & Relocation Guides',
    subtitle: 'Data-backed financial playbooks powered by CityNetPay’s deterministic 30-city, 25-jurisdiction tax engine.',
    readMore: 'Read Full Data Guide',
    minRead: 'min read'
  },
  ja: {
    title: '2026年 海外転職・税金・購買力データガイド',
    subtitle: '世界30都市・25税区の公式税率エンジンに基づく実践的な海外移住・節税シミュレーション記事一覧。',
    readMore: '詳細データを見る',
    minRead: '分で読了'
  },
  de: {
    title: 'Gehalts-, Steuer- & Umzugs-Guides 2026',
    subtitle: 'Datenbasierte Finanz-Analysen auf Basis unserer deterministischen Steuer-Engine für 30 Weltstädte.',
    readMore: 'Guide lesen',
    minRead: 'Min. Lesezeit'
  },
  fr: {
    title: 'Guides Salaire, Fiscalité & Expatriation 2026',
    subtitle: 'Analyses chiffrées basées sur notre moteur fiscal déterministe couvrant 30 villes mondiales.',
    readMore: 'Lire le guide',
    minRead: 'min de lecture'
  },
  es: {
    title: 'Guías de Salario Neto, Impuestos y Reubicación 2026',
    subtitle: 'Análisis con datos exactos generados por nuestro motor fiscal para 30 ciudades globales.',
    readMore: 'Leer guía completa',
    minRead: 'min de lectura'
  },
  ko: {
    title: '2026년 글로벌 연봉·세금 함정·해외 이주 가이드',
    subtitle: '전 세계 30개 도시·25개 세무 관할의 공식 세율 엔진으로 검증한 데이터 기반 심층 가이드.',
    readMore: '가이드 보기',
    minRead: '분 소요'
  },
  zh: {
    title: '2026 全球薪资、避税陷阱与跨国搬迁深度指南',
    subtitle: '基于 CityNetPay 30 城 25 税区确定性税制引擎实时运算的数据专题，助你避开高税陷阱与购买力幻觉。',
    readMore: '阅读完整数据报告',
    minRead: '分钟阅读'
  }
}

const tCopy = computed(() => HUB_COPY[currentLocale.value])
const canonicalUrl = computed(() => {
  const prefix = currentLocale.value === 'en' ? '' : `/${currentLocale.value}`
  return `${config.public.siteUrl}${prefix}/guides/`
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
  <div class="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
    <header class="space-y-3">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
        2026 Research &amp; Data Playbooks
      </div>
      <h1 class="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-white">
        {{ tCopy.title }}
      </h1>
      <p class="text-base text-zinc-600 dark:text-zinc-400 max-w-3xl">
        {{ tCopy.subtitle }}
      </p>
    </header>

    <div class="grid grid-cols-1 gap-6">
      <article
        v-for="guide in RELOCATION_GUIDES"
        :key="guide.slug"
        class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 hover:border-emerald-500 transition-colors space-y-4"
      >
        <div class="flex flex-wrap items-center gap-3 text-xs text-zinc-500 font-mono">
          <span class="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 uppercase">{{ guide.category }}</span>
          <span>{{ guide.readingMinutes }} {{ tCopy.minRead }}</span>
          <span>Updated {{ guide.updatedAt }}</span>
        </div>

        <h2 class="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white leading-snug">
          <NuxtLink :to="localePath(`/guides/${guide.slug}`)" class="hover:text-emerald-600 transition-colors">
            {{ guide.titles[currentLocale] }}
          </NuxtLink>
        </h2>

        <p class="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
          {{ guide.executiveSummary[currentLocale] }}
        </p>

        <div class="pt-2">
          <NuxtLink :to="localePath(`/guides/${guide.slug}`)">
            <UButton color="emerald" variant="soft" size="sm" trailing-icon="i-heroicons-arrow-right">
              {{ tCopy.readMore }}
            </UButton>
          </NuxtLink>
        </div>
      </article>
    </div>
  </div>
</template>
