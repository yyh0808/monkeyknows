<script setup lang="ts">
import { CITIES, FX_RATES } from '#shared/engine/compare'
import { calculateTax, EXPAT_REGIME_SUPPORTED } from '#shared/tax/registry'
import { getCityName, getCountryName, normalizeLocale, type SupportedLocale } from '#shared/i18n/catalog'

const { locale } = useI18n()
const localePath = useLocalePath()
const config = useRuntimeConfig()
const currentLocale = computed(() => normalizeLocale(locale.value))

const COPY: Record<SupportedLocale, {
  title: string
  subtitle: string
  s1Title: string
  s2Title: string
  s3Title: string
  s4Title: string
  colCountry: string
  colCities: string
  colAuthority: string
  colExpat: string
  disclaimerTitle: string
}> = {
  en: {
    title: 'Methodology, Official Tax Sources & Open Data',
    subtitle: 'CityNetPay computes deterministic 2026 after-tax salaries and real purchasing power across 30 global cities and 25 tax jurisdictions using published statutory schedules and official statistical indices.',
    s1Title: '1. Core Purchasing Power & Break-Even Formula',
    s2Title: '2. Official 2025/2026 Government Tax Authority Directory (25 Jurisdictions)',
    s3Title: '3. Cost-of-Living & FX Methodology',
    s4Title: '4. AI Agent & Remote MCP Verification',
    colCountry: 'Country / Region',
    colCities: 'Cities Covered',
    colAuthority: 'Statutory Tax Reference',
    colExpat: 'Expat Regime',
    disclaimerTitle: 'Editorial Independence & Calculation Disclaimer'
  },
  ja: {
    title: '算出方法・公式税制データソース・オープンデータ',
    subtitle: 'CityNetPayは世界30都市・25税区の2026年公式税率表と公的統計データに基づき、確定的アルゴリズムで手取り年収と実質購買力を算出します。',
    s1Title: '1. 実質購買力および損益分岐年収の算出式',
    s2Title: '2. 2025/2026年 各国税務当局データソース一覧（全25税区）',
    s3Title: '3. 生活費基準と為替レートの算出基準',
    s4Title: '4. AIエージェント・リモートMCP連携',
    colCountry: '国・地域',
    colCities: '対象都市',
    colAuthority: '公式税制ソース',
    colExpat: '駐在員優遇税制',
    disclaimerTitle: '編集方針・免責事項'
  },
  de: {
    title: 'Methodik, offizielle Steuerquellen & offene Daten',
    subtitle: 'CityNetPay berechnet deterministische Nettogehälter 2026 und reale Kaufkraft für 30 Weltstädte und 25 Steuergebiete anhand offizieller Steuertarife und Statistikdaten.',
    s1Title: '1. Kaufkraft- und Äquivalenzgehalts-Formel',
    s2Title: '2. Verzeichnis der 25 offiziellen Steuerbehörden (2025/2026)',
    s3Title: '3. Lebenshaltungskosten- und Wechselkurs-Methodik',
    s4Title: '4. AI-Agent- & Remote-MCP-Schnittstelle',
    colCountry: 'Land / Region',
    colCities: 'Städte',
    colAuthority: 'Offizielle Steuerquelle',
    colExpat: 'Expat-Regelung',
    disclaimerTitle: 'Unabhängigkeit & Haftungsausschluss'
  },
  fr: {
    title: 'Méthodologie, sources fiscales officielles et données ouvertes',
    subtitle: 'CityNetPay calcule de manière déterministe les salaires nets 2026 et le pouvoir d’achat réel dans 30 villes mondiales et 25 juridictions fiscales.',
    s1Title: '1. Formule de pouvoir d’achat et de salaire équivalent',
    s2Title: '2. Répertoire des 25 administrations fiscales officielles (2025/2026)',
    s3Title: '3. Coût de la vie et taux de change',
    s4Title: '4. Accès AI Agent & Serveur MCP',
    colCountry: 'Pays / Région',
    colCities: 'Villes couvertes',
    colAuthority: 'Source fiscale officielle',
    colExpat: 'Régime expatrié',
    disclaimerTitle: 'Indépendance éditoriale et avertissement'
  },
  es: {
    title: 'Metodología, fuentes fiscales oficiales y datos abiertos',
    subtitle: 'CityNetPay calcula de forma determinista salarios netos 2026 y poder adquisitivo real en 30 ciudades globales y 25 jurisdicciones fiscales.',
    s1Title: '1. Fórmula de poder adquisitivo y salario equivalente',
    s2Title: '2. Directorio oficial de 25 autoridades fiscales (2025/2026)',
    s3Title: '3. Costo de vida y tipos de cambio',
    s4Title: '4. Acceso AI Agent y servidor MCP',
    colCountry: 'País / Región',
    colCities: 'Ciudades',
    colAuthority: 'Fuente fiscal oficial',
    colExpat: 'Régimen expatriados',
    disclaimerTitle: 'Independencia editorial y descargo legal'
  },
  ko: {
    title: '산출 방법론, 공식 세율 출처 및 오픈 데이터',
    subtitle: 'CityNetPay는 2026년 공식 세율표와 국제 통계 데이터를 기반으로 전 세계 30개 도시·25개 세무 관할의 실수령액과 구매력을 결정론적으로 계산합니다.',
    s1Title: '1. 실질 구매력 및 동일 저축 연봉 산출식',
    s2Title: '2. 2025/2026년 25개 세무 당국 공식 출처 목록',
    s3Title: '3. 생활비 기준 및 환율 데이터',
    s4Title: '4. AI 에이전트 및 원격 MCP 연동',
    colCountry: '국가 / 지역',
    colCities: '지원 도시',
    colAuthority: '공식 세무 출처',
    colExpat: '외국인 세제 혜택',
    disclaimerTitle: '편집 독립성 및 면책 조항'
  },
  zh: {
    title: '计算方法论、官方税制来源与开源数据说明',
    subtitle: 'CityNetPay 基于各国 2025/2026 官方税率表与权威统计机构数据，通过确定性算法计算全球 30 座城市、25 个税区的真实税后实得与搬迁购买力。',
    s1Title: '1. 核心购买力与等效年薪反推公式',
    s2Title: '2. 全球 25 个税区官方税务来源目录（2025/2026）',
    s3Title: '3. 生活成本基准与汇率来源说明',
    s4Title: '4. AI Agent 与远程 MCP 接口校验',
    colCountry: '国家 / 地区',
    colCities: '覆盖城市',
    colAuthority: '官方税法来源',
    colExpat: '外籍税收优惠',
    disclaimerTitle: '编辑独立性与免责声明'
  }
}

const tCopy = computed(() => COPY[currentLocale.value])

// Group all 30 cities by tax jurisdiction and attach live statutory source metadata
const jurisdictionRows = computed(() => {
  const grouped = new Map<string, typeof CITIES>()
  for (const city of CITIES) {
    const arr = grouped.get(city.jurisdictionId) || []
    arr.push(city)
    grouped.set(city.jurisdictionId, arr)
  }

  return Array.from(grouped.entries()).map(([jurisdictionId, cities]) => {
    const sampleCity = cities[0]!
    const taxSample = calculateTax({
      jurisdictionId: sampleCity.jurisdictionId,
      grossAnnualLocal: sampleCity.defaultReferenceSalaryLocal
    })
    const expat = EXPAT_REGIME_SUPPORTED[sampleCity.jurisdictionId]
    return {
      jurisdictionId,
      country: getCountryName(sampleCity, currentLocale.value),
      citiesLabel: cities.map(c => getCityName(c, currentLocale.value)).join(', '),
      citySlugs: cities.map(c => ({ slug: c.slug, name: getCityName(c, currentLocale.value) })),
      sourceName: taxSample.sourceName,
      sourceUrl: taxSample.sourceUrl,
      expatLabel: expat ? (expat[currentLocale.value] || expat.en) : '—'
    }
  })
})

const canonicalUrl = computed(() => {
  const prefix = currentLocale.value === 'en' ? '' : `/${currentLocale.value}`
  return `${config.public.siteUrl}${prefix}/methodology/`
})

useSeoMeta({
  title: () => tCopy.value.title,
  description: () => tCopy.value.subtitle
})

useHead(() => ({
  link: [{ rel: 'canonical', href: canonicalUrl.value }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: tCopy.value.title,
        description: tCopy.value.subtitle,
        url: canonicalUrl.value,
        dateModified: FX_RATES.updatedAt,
        publisher: {
          '@type': 'Organization',
          name: 'CityNetPay',
          url: `${config.public.siteUrl}/`
        }
      })
    }
  ]
}))
</script>

<template>
  <div class="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
    <header class="space-y-3">
      <h1 class="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-white">
        {{ tCopy.title }}
      </h1>
      <p class="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
        {{ tCopy.subtitle }}
      </p>
    </header>

    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-4">
      <h2 class="text-xl font-semibold text-zinc-900 dark:text-white">{{ tCopy.s1Title }}</h2>
      <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
        For each city, CityNetPay executes a deterministic TypeScript tax engine covering progressive federal/national brackets, standard deductions, state/provincial/cantonal/municipal income taxes, and capped statutory employee social security contributions (including edge-case rules such as the UK £100,000 personal allowance taper, Japan's Year-2 10% resident tax lag, Hong Kong's 15% standard rate cap, and optional expat regimes). Next, realistic household living expenses are subtracted before converting disposable monthly savings into USD.
      </p>
      <div class="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-4 font-mono text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 overflow-x-auto">
        Monthly Net Savings (USD) = FX_USD(Net Monthly Pay - Monthly Living Expenses)<br>
        Equivalent Gross Salary = BinarySearch(Target Gross ⇒ Target Monthly Savings USD = Source Monthly Savings USD)
      </div>
    </section>

    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-4">
      <h2 class="text-xl font-semibold text-zinc-900 dark:text-white">{{ tCopy.s2Title }}</h2>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr class="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <th class="py-2.5 pr-4 font-medium">{{ tCopy.colCountry }}</th>
              <th class="py-2.5 px-4 font-medium">{{ tCopy.colCities }}</th>
              <th class="py-2.5 px-4 font-medium">{{ tCopy.colAuthority }}</th>
              <th class="py-2.5 pl-4 font-medium">{{ tCopy.colExpat }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            <tr v-for="row in jurisdictionRows" :key="row.jurisdictionId">
              <td class="py-2.5 pr-4 font-medium text-zinc-900 dark:text-white whitespace-nowrap">{{ row.country }}</td>
              <td class="py-2.5 px-4 text-zinc-700 dark:text-zinc-300">
                <template v-for="(c, idx) in row.citySlugs" :key="c.slug">
                  <NuxtLink :to="localePath(`/city/${c.slug}`)" class="hover:text-emerald-600 underline decoration-zinc-300 dark:decoration-zinc-700">
                    {{ c.name }}
                  </NuxtLink><span v-if="idx < row.citySlugs.length - 1">, </span>
                </template>
              </td>
              <td class="py-2.5 px-4">
                <a
                  :href="row.sourceUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  {{ row.sourceName }}
                </a>
              </td>
              <td class="py-2.5 pl-4 text-zinc-600 dark:text-zinc-400">{{ row.expatLabel }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-4">
      <h2 class="text-xl font-semibold text-zinc-900 dark:text-white">{{ tCopy.s3Title }}</h2>
      <ul class="space-y-2.5 text-sm text-zinc-600 dark:text-zinc-400 list-disc pl-5 leading-relaxed">
        <li><strong>Cost-of-Living Baselines</strong>: Derived from World Bank International Comparison Program (ICP), OECD Comparative Price Levels, Eurostat HICP, and US BEA Regional Price Parities (RPP), paired with real-time rent sliders so users can substitute their exact neighborhood lease quote.</li>
        <li><strong>Exchange Rates</strong>: ECB / Frankfurter open reference rates (current verified snapshot: <span class="font-mono text-zinc-900 dark:text-zinc-200">{{ FX_RATES.updatedAt }}</span>).</li>
        <li><strong>Automated Regression Testing</strong>: Every tax jurisdiction and all 100 city-pair corridors are validated by automated unit tests checking zero-income boundaries, monotonic net income, marginal tax traps, and binary-search convergence.</li>
      </ul>
    </section>

    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-4">
      <h2 class="text-xl font-semibold text-zinc-900 dark:text-white">{{ tCopy.s4Title }}</h2>
      <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
        AI assistants frequently hallucinate international tax brackets, social security caps, and local resident taxes. CityNetPay exposes our exact deterministic TypeScript engine via REST JSON API and a stateless remote Model Context Protocol (MCP) endpoint:
      </p>
      <div class="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-4 font-mono text-xs space-y-1 text-zinc-800 dark:text-zinc-200 overflow-x-auto">
        <div>Discovery: https://citynetpay.com/llms.txt</div>
        <div>REST API:  POST https://api.citynetpay.com/api/v1/compare</div>
        <div>MCP URL:   POST https://api.citynetpay.com/mcp</div>
      </div>
    </section>

    <section class="rounded-2xl border border-amber-300/60 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20 p-6 space-y-2">
      <h2 class="text-base font-semibold text-amber-900 dark:text-amber-300">{{ tCopy.disclaimerTitle }}</h2>
      <p class="text-sm text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
        All calculations are deterministic estimates based on standard salaried employment assumptions and published tax tables for educational and relocation-planning purposes only. Actual tax liability depends on personal deductions, stock options/RSUs, bilateral tax treaties, marital filing rules, and local surcharges. CityNetPay calculations are strictly independent of any advertising or affiliate partner relationships.
      </p>
    </section>
  </div>
</template>
