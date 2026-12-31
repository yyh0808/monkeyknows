<script setup lang="ts">
import { normalizeLocale, type SupportedLocale } from '#shared/i18n/catalog'

const localePath = useLocalePath()
const { locale } = useI18n()
const config = useRuntimeConfig()
const currentLocale = computed(() => normalizeLocale(locale.value))

const COPY: Record<SupportedLocale, { title: string; lead: string; ctaStart: string; ctaMethod: string }> = {
  en: {
    title: 'About CityNetPay',
    lead: 'Making international job offers and relocation decisions transparent through exact tax math and real purchasing power across 30 global cities.',
    ctaStart: 'Start Comparing Cities',
    ctaMethod: 'Read Methodology & Tax Sources'
  },
  ja: {
    title: 'CityNetPay について',
    lead: '世界30都市・25税区の公式税率表と生活費統計をもとに、海外転職・移住時の本当の手取り額と実質貯蓄力を透明化するプラットフォームです。',
    ctaStart: '都市比較を始める',
    ctaMethod: '算出方法・公式ソースを見る'
  },
  de: {
    title: 'Über CityNetPay',
    lead: 'Transparente internationale Gehalts- und Umzugsvergleiche mit exakter Steuerberechnung und realer Kaufkraft für 30 Weltstädte.',
    ctaStart: 'Städte vergleichen',
    ctaMethod: 'Methodik & Steuerquellen'
  },
  fr: {
    title: 'À propos de CityNetPay',
    lead: 'Rendre transparentes les offres d’emploi internationales grâce au calcul fiscal exact et au pouvoir d’achat réel dans 30 grandes villes.',
    ctaStart: 'Comparer les villes',
    ctaMethod: 'Méthodologie et sources'
  },
  es: {
    title: 'Acerca de CityNetPay',
    lead: 'Hacemos transparentes las ofertas laborales internacionales con cálculos fiscales exactos y poder adquisitivo real en 30 ciudades globales.',
    ctaStart: 'Comparar ciudades',
    ctaMethod: 'Ver metodología y fuentes'
  },
  ko: {
    title: 'CityNetPay 소개',
    lead: '전 세계 30개 도시·25개 세무 관할의 공식 세율표와 생활비 지표를 바탕으로 해외 이직·이주 시 실질 실수령액과 저축 여력을 투명하게 비교합니다.',
    ctaStart: '도시 비교 시작하기',
    ctaMethod: '산출 방법론 및 출처 보기'
  },
  zh: {
    title: '关于 CityNetPay',
    lead: '基于全球 30 座城市、25 个税区的官方税率表与权威生活成本基准，让跨国 Offer 对比与搬迁购买力计算清晰透明。',
    ctaStart: '开始双城对比',
    ctaMethod: '查看计算方法与官方来源'
  }
}

const tCopy = computed(() => COPY[currentLocale.value])
const canonicalUrl = computed(() => {
  const prefix = currentLocale.value === 'en' ? '' : `/${currentLocale.value}`
  return `${config.public.siteUrl}${prefix}/about/`
})

useSeoMeta({
  title: () => tCopy.value.title,
  description: () => tCopy.value.lead
})

useHead(() => ({
  link: [{ rel: 'canonical', href: canonicalUrl.value }]
}))
</script>

<template>
  <div class="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
    <header class="space-y-3">
      <h1 class="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-white">{{ tCopy.title }}</h1>
      <p class="text-lg text-zinc-600 dark:text-zinc-400">
        {{ tCopy.lead }}
      </p>
    </header>

    <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-5 text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
      <p>
        Comparing a $165,000 offer in San Francisco against ¥12,000,000 in Tokyo, £100,000 in London against AED 420,000 in Dubai, or €85,000 in Paris against CHF 145,000 in Zurich is notoriously misleading if you only look at nominal exchange rates or generic consumer price indexes.
      </p>
      <p>
        <strong>CityNetPay (citynetpay.com)</strong> combines published 2025/2026 national, state, provincial, and municipal tax tables across <strong>30 global cities and 25 tax jurisdictions</strong>, statutory social security caps, inbound expat tax regimes (such as the Dutch 30% ruling, Spanish Beckham Law, Portugal IFICI 20%, and Singapore EP 0% CPF), and official statistical cost-of-living baselines into one fast, privacy-first engine available in 7 languages.
      </p>
      <p>
        Every calculation runs deterministically in your browser (with zero personal salary tracking) and via our stateless remote Model Context Protocol (MCP) server, ensuring both humans and AI assistants get auditable, reproducible results.
      </p>

      <div class="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
        <h2 class="text-base font-semibold text-zinc-900 dark:text-white">How CityNetPay Is Funded &amp; Editorial Independence</h2>
        <p class="text-sm">
          CityNetPay is free to use. To support ongoing tax-table maintenance, server hosting, and open MCP access, we may display non-intrusive display advertisements (such as Google AdSense) and include clearly disclosed affiliate links to relocation services like multi-currency transfers or international health insurance. Advertising and affiliate partnerships never alter our tax formulas, city benchmarks, or comparison verdicts.
        </p>
      </div>

      <div class="pt-4 flex flex-wrap gap-3">
        <NuxtLink :to="localePath('/')">
          <UButton color="emerald">{{ tCopy.ctaStart }}</UButton>
        </NuxtLink>
        <NuxtLink :to="localePath('/methodology')">
          <UButton color="gray" variant="outline">{{ tCopy.ctaMethod }}</UButton>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
