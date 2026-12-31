import { CITIES, buildCitySnapshot, compareCities, DEFAULT_LIFESTYLE, formatMoney, getCityBySlug } from '../engine/compare'
import { calculateTax } from '../tax/registry'
import { getCityName, type SupportedLocale } from '../i18n/catalog'

export interface GuideTable {
  caption: string
  headers: string[]
  rows: string[][]
}

export interface GuideSection {
  heading: string
  paragraphs: string[]
  table?: GuideTable
}

export interface RelocationGuide {
  slug: string
  category: 'rankings' | 'us-tax' | 'europe-expat' | 'uk-tax' | 'apac-relocation' | 'low-tax-hubs' | 'remote-arbitrage'
  readingMinutes: number
  updatedAt: string
  featuredPairs: Array<{ from: string; to: string }>
  affiliateFromSlug: string
  affiliateToSlug: string
  titles: Record<SupportedLocale, string>
  descriptions: Record<SupportedLocale, string>
  executiveSummary: Record<SupportedLocale, string>
  sections: GuideSection[]
  keyTakeaways: string[]
}

function buildGlobal30CityRankingTable(): GuideTable {
  const rows = CITIES.map(city => {
    const snap = buildCitySnapshot(city, city.defaultReferenceSalaryLocal, DEFAULT_LIFESTYLE, {
      filingStatus: 'single',
      expatTaxRegime: city.jurisdictionId === 'sg'
    })
    return {
      city,
      snap
    }
  })
    .sort((a, b) => b.snap.monthlySavingsUsd - a.snap.monthlySavingsUsd)
    .map((item, idx) => [
      `#${idx + 1}`,
      item.city.nameEn,
      formatMoney(item.city.defaultReferenceSalaryLocal, item.city.currency),
      `${(item.snap.tax.effectiveTaxRate * 100).toFixed(1)}%`,
      formatMoney(item.snap.netMonthlyUsd, 'USD'),
      formatMoney(item.snap.expenses.totalMonthlyUsd, 'USD'),
      `${formatMoney(item.snap.monthlySavingsUsd, 'USD')}/mo`
    ])

  return {
    caption: '2026 Live Deterministic Net Savings Ranking Across All 30 Global Cities (Single, 1BR City Center)',
    headers: ['Rank', 'City', 'Benchmark Gross', 'Effective Tax', 'Net Pay (USD/mo)', 'Living Cost (USD/mo)', 'Monthly Savings'],
    rows
  }
}

function buildUsStatesComparisonTable(): GuideTable {
  const salaries = [100000, 150000, 250000, 400000]
  const usCities = [
    { slug: 'san-francisco', label: 'San Francisco (CA)' },
    { slug: 'new-york', label: 'New York City (NY+NYC)' },
    { slug: 'boston', label: 'Boston (MA)' },
    { slug: 'chicago', label: 'Chicago (IL)' },
    { slug: 'seattle', label: 'Seattle (WA · 0% State)' },
    { slug: 'austin', label: 'Austin (TX · 0% State)' },
    { slug: 'miami', label: 'Miami (FL · 0% State)' }
  ]

  const rows = usCities.map(({ slug, label }) => {
    const city = getCityBySlug(slug)!
    const cols = salaries.map(gross => {
      const tax = calculateTax({ jurisdictionId: city.jurisdictionId, grossAnnualLocal: gross })
      return `${formatMoney(tax.netAnnual, 'USD')} (${(tax.effectiveTaxRate * 100).toFixed(1)}%)`
    })
    return [label, ...cols]
  })

  return {
    caption: '2026 US Annual Net Take-Home Pay & Effective Tax Rate by State (Single Filer)',
    headers: ['US City & Tax Regime', '$100,000 Gross', '$150,000 Gross', '$250,000 Gross', '$400,000 Gross'],
    rows
  }
}

function buildUsRelocationSavingsTable(): GuideTable {
  const corridors: Array<[string, string, number]> = [
    ['san-francisco', 'austin', 180000],
    ['san-francisco', 'seattle', 180000],
    ['san-francisco', 'miami', 180000],
    ['new-york', 'miami', 175000],
    ['new-york', 'austin', 175000],
    ['boston', 'miami', 155000],
    ['chicago', 'austin', 140000]
  ]

  const rows = corridors.map(([from, to, gross]) => {
    const res = compareCities({
      fromCitySlug: from,
      toCitySlug: to,
      fromGrossAnnualLocal: gross,
      toGrossAnnualLocal: gross
    })
    return [
      `${res.from.city.nameEn} → ${res.to.city.nameEn}`,
      formatMoney(gross, 'USD'),
      `${(res.from.tax.effectiveTaxRate * 100).toFixed(1)}% → ${(res.to.tax.effectiveTaxRate * 100).toFixed(1)}%`,
      `+${formatMoney(Math.max(0, res.monthlySavingsDiffUsd), 'USD')}/mo`,
      `+${formatMoney(Math.max(0, res.fiveYearSavingsDiffUsd), 'USD')}`,
      formatMoney(res.equivalent.requiredGrossLocal, 'USD')
    ]
  })

  return {
    caption: 'Same Gross Salary Moved to a 0%-State-Tax US Hub: Monthly & 5-Year Wealth Gain',
    headers: ['Corridor', 'Same Salary', 'Tax Rate Shift', 'Extra Savings / Mo', '5-Year Gain', 'Break-Even Offer Needed'],
    rows
  }
}

function buildEuropeExpatTable(): GuideTable {
  const grossEur = 100000
  const scenarios = [
    { label: 'Amsterdam (Standard)', jid: 'nl' as const, expat: false, currency: 'EUR' },
    { label: 'Amsterdam (30% Ruling)', jid: 'nl' as const, expat: true, currency: 'EUR' },
    { label: 'Madrid (Standard IRPF)', jid: 'es-md' as const, expat: false, currency: 'EUR' },
    { label: 'Madrid / Barcelona (Beckham Law 24%)', jid: 'es-ct' as const, expat: true, currency: 'EUR' },
    { label: 'Lisbon (Standard IRS)', jid: 'pt' as const, expat: false, currency: 'EUR' },
    { label: 'Lisbon (IFICI / NHR 2.0 20%)', jid: 'pt' as const, expat: true, currency: 'EUR' },
    { label: 'Berlin / Munich (Standard)', jid: 'de' as const, expat: false, currency: 'EUR' },
    { label: 'Paris (Standard)', jid: 'fr' as const, expat: false, currency: 'EUR' },
    { label: 'Dublin (Standard)', jid: 'ie' as const, expat: false, currency: 'EUR' }
  ]

  const rows = scenarios.map(s => {
    const tax = calculateTax({ jurisdictionId: s.jid, grossAnnualLocal: grossEur, expatTaxRegime: s.expat })
    return [
      s.label,
      formatMoney(grossEur, s.currency),
      formatMoney(tax.totalTax, s.currency),
      `${(tax.effectiveTaxRate * 100).toFixed(1)}%`,
      formatMoney(tax.netAnnual, s.currency),
      formatMoney(tax.netMonthly, s.currency)
    ]
  })

  return {
    caption: '€100,000 Gross Salary Across Major European Hubs: Standard vs Expat Tax Regimes (2026)',
    headers: ['City & Tax Regime', 'Gross Annual', 'Total Tax + Social', 'Effective Rate', 'Net Annual', 'Net Monthly'],
    rows
  }
}

function buildUkTrapTable(): GuideTable {
  const tiers = [80000, 100000, 115000, 125140, 150000, 200000]
  const rows = tiers.map(gross => {
    const uk = calculateTax({ jurisdictionId: 'uk', grossAnnualLocal: gross })
    const vsDubai = compareCities({ fromCitySlug: 'london', toCitySlug: 'dubai', fromGrossAnnualLocal: gross })
    const vsZurich = compareCities({ fromCitySlug: 'london', toCitySlug: 'zurich', fromGrossAnnualLocal: gross })
    const vsSg = compareCities({ fromCitySlug: 'london', toCitySlug: 'singapore', fromGrossAnnualLocal: gross })
    return [
      formatMoney(gross, 'GBP'),
      formatMoney(uk.netAnnual, 'GBP'),
      `${(uk.effectiveTaxRate * 100).toFixed(1)}%`,
      `${(uk.marginalTaxRate * 100).toFixed(1)}%`,
      formatMoney(vsDubai.equivalent.requiredGrossLocal, 'AED'),
      formatMoney(vsZurich.equivalent.requiredGrossLocal, 'CHF'),
      formatMoney(vsSg.equivalent.requiredGrossLocal, 'SGD')
    ]
  })

  return {
    caption: 'London Take-Home Pay Across the £100k–£125,140 62% Tax Trap vs Equivalent Offers Abroad',
    headers: ['London Gross', 'London Net / Yr', 'Effective Tax', 'Marginal Rate', 'Dubai Eq. (AED)', 'Zurich Eq. (CHF)', 'Singapore Eq. (SGD)'],
    rows
  }
}

function buildJapanTable(): GuideTable {
  const tiers = [6000000, 8000000, 10000000, 12000000, 15000000, 20000000]
  const rows = tiers.map(gross => {
    const jp = calculateTax({ jurisdictionId: 'jp', grossAnnualLocal: gross })
    const year1NetMonthly = Math.round((jp.netAnnual + jp.localOrStateTax) / 12)
    const vsSf = compareCities({ fromCitySlug: 'tokyo', toCitySlug: 'san-francisco', fromGrossAnnualLocal: gross })
    return [
      formatMoney(gross, 'JPY'),
      formatMoney(year1NetMonthly, 'JPY'),
      formatMoney(jp.netMonthly, 'JPY'),
      formatMoney(jp.localOrStateTax, 'JPY'),
      `${(jp.effectiveTaxRate * 100).toFixed(1)}%`,
      formatMoney(vsSf.equivalent.requiredGrossLocal, 'USD')
    ]
  })

  return {
    caption: 'Tokyo 2026 Salary Take-Home: Year-1 Cashflow vs Year-2 (After 10% Resident Tax Kicks In)',
    headers: ['Tokyo Gross (JPY)', 'Year-1 Net / Mo', 'Year-2+ Net / Mo', 'Annual Resident Tax', 'Effective Rate', 'SF Equivalent (USD)'],
    rows
  }
}

function buildLowTaxHubsTable(): GuideTable {
  const usdSalaries = [100000, 150000, 200000, 300000]
  const hubs = [
    { slug: 'dubai', label: 'Dubai (UAE · 0% PIT)', expat: false },
    { slug: 'singapore', label: 'Singapore (EP · 0% CPF)', expat: true },
    { slug: 'hong-kong', label: 'Hong Kong (15% Cap)', expat: false },
    { slug: 'zurich', label: 'Zurich (Switzerland)', expat: false },
    { slug: 'london', label: 'London (UK Benchmark)', expat: false },
    { slug: 'san-francisco', label: 'San Francisco (CA Benchmark)', expat: false }
  ]

  const rows = hubs.map(h => {
    const city = getCityBySlug(h.slug)!
    const cols = usdSalaries.map(usd => {
      const fx = compareCities({ fromCitySlug: 'san-francisco', toCitySlug: h.slug, fromGrossAnnualLocal: usd })
      const grossLocal = Math.round(usd * (city.defaultReferenceSalaryLocal / Math.max(1, fx.to.tax.grossAnnual || 1)) * 1)
      void grossLocal
      const snap = buildCitySnapshot(city, Math.round(usd * (city.currency === 'USD' ? 1 : (city.currency === 'AED' ? 3.6725 : city.currency === 'SGD' ? 1.34 : city.currency === 'HKD' ? 7.78 : city.currency === 'CHF' ? 0.88 : 0.79))), DEFAULT_LIFESTYLE, {
        expatTaxRegime: h.expat
      })
      return `${formatMoney(snap.monthlySavingsUsd, 'USD')}/mo (${(snap.tax.effectiveTaxRate * 100).toFixed(1)}% tax)`
    })
    return [h.label, ...cols]
  })

  return {
    caption: 'Monthly Net Savings (USD) After Taxes & 1BR Center Living Costs at Equivalent USD Salaries (2026)',
    headers: ['Global Hub', '$100k USD Eq.', '$150k USD Eq.', '$200k USD Eq.', '$300k USD Eq.'],
    rows
  }
}

function buildDachComparisonTable(): GuideTable {
  const tiers: Array<[number, number]> = [
    [70000, 110000],
    [90000, 135000],
    [110000, 160000],
    [140000, 200000],
    [180000, 250000]
  ]
  const rows = tiers.map(([eur, chf]) => {
    const res = compareCities({
      fromCitySlug: 'munich',
      toCitySlug: 'zurich',
      fromGrossAnnualLocal: eur,
      toGrossAnnualLocal: chf
    })
    return [
      `${formatMoney(eur, 'EUR')} vs ${formatMoney(chf, 'CHF')}`,
      `${(res.from.tax.effectiveTaxRate * 100).toFixed(1)}%`,
      `${(res.to.tax.effectiveTaxRate * 100).toFixed(1)}%`,
      `${formatMoney(res.from.monthlySavingsUsd, 'USD')}/mo`,
      `${formatMoney(res.to.monthlySavingsUsd, 'USD')}/mo`,
      `${res.fiveYearSavingsDiffUsd >= 0 ? '+' : ''}${formatMoney(res.fiveYearSavingsDiffUsd, 'USD')}`
    ]
  })

  return {
    caption: 'Munich (Germany) vs Zurich (Switzerland) 2026: Effective Tax, Monthly Savings & 5-Year Wealth Delta',
    headers: ['Gross Offer Pair', 'Munich Tax', 'Zurich Tax', 'Munich Savings', 'Zurich Savings', '5-Year Zurich Advantage'],
    rows
  }
}

function buildCanadaUsTable(): GuideTable {
  const corridors: Array<[string, string, number, number]> = [
    ['toronto', 'seattle', 130000, 165000],
    ['toronto', 'new-york', 130000, 175000],
    ['toronto', 'austin', 130000, 155000],
    ['vancouver', 'seattle', 135000, 170000],
    ['vancouver', 'san-francisco', 135000, 190000],
    ['toronto', 'miami', 140000, 150000]
  ]
  const rows = corridors.map(([from, to, fg, tg]) => {
    const res = compareCities({ fromCitySlug: from, toCitySlug: to, fromGrossAnnualLocal: fg, toGrossAnnualLocal: tg })
    return [
      `${res.from.city.nameEn} → ${res.to.city.nameEn}`,
      `${formatMoney(fg, 'CAD')} → ${formatMoney(tg, 'USD')}`,
      `${(res.from.tax.effectiveTaxRate * 100).toFixed(1)}% → ${(res.to.tax.effectiveTaxRate * 100).toFixed(1)}%`,
      `${formatMoney(res.from.monthlySavingsUsd, 'USD')} → ${formatMoney(res.to.monthlySavingsUsd, 'USD')}`,
      `+${formatMoney(Math.max(0, res.fiveYearSavingsDiffUsd), 'USD')}`
    ]
  })
  return {
    caption: 'Canada (CAD) vs US Tech Hubs (USD) 2026: Real Take-Home & 5-Year Net Wealth Gap',
    headers: ['Corridor', 'Typical Offer Shift', 'Effective Tax Shift', 'Monthly Savings (USD)', '5-Year US Wealth Gain'],
    rows
  }
}

function buildAustraliaUkSgTable(): GuideTable {
  const pairs: Array<[string, string, number, number]> = [
    ['sydney', 'london', 150000, 95000],
    ['sydney', 'singapore', 150000, 145000],
    ['sydney', 'dubai', 150000, 400000],
    ['melbourne', 'london', 140000, 90000],
    ['melbourne', 'singapore', 140000, 135000],
    ['sydney', 'san-francisco', 150000, 175000]
  ]
  const rows = pairs.map(([from, to, fg, tg]) => {
    const res = compareCities({ fromCitySlug: from, toCitySlug: to, fromGrossAnnualLocal: fg, toGrossAnnualLocal: tg })
    return [
      `${res.from.city.nameEn} vs ${res.to.city.nameEn}`,
      `${formatMoney(fg, res.from.city.currency)} vs ${formatMoney(tg, res.to.city.currency)}`,
      `${(res.from.tax.effectiveTaxRate * 100).toFixed(1)}% vs ${(res.to.tax.effectiveTaxRate * 100).toFixed(1)}%`,
      `${res.monthlySavingsDiffUsd >= 0 ? '+' : ''}${formatMoney(res.monthlySavingsDiffUsd, 'USD')}/mo`,
      formatMoney(res.equivalent.requiredGrossLocal, res.to.city.currency)
    ]
  })
  return {
    caption: 'Australia (Sydney & Melbourne) vs London, Singapore, Dubai & US (2026)',
    headers: ['City Pair', 'Benchmark Offers', 'Effective Tax', 'Monthly Diff (USD)', 'Target Break-Even'],
    rows
  }
}

function buildRemoteGeoArbitrageTable(): GuideTable {
  const usdSalary = 150000
  const destinations = [
    { slug: 'dubai', label: 'Dubai (0% PIT)', fxMult: 3.6725, expat: false },
    { slug: 'austin', label: 'Austin, TX (0% State)', fxMult: 1, expat: false },
    { slug: 'miami', label: 'Miami, FL (0% State)', fxMult: 1, expat: false },
    { slug: 'lisbon', label: 'Lisbon (IFICI 20%)', fxMult: 0.92, expat: true },
    { slug: 'madrid', label: 'Madrid (Beckham 24%)', fxMult: 0.92, expat: true },
    { slug: 'tokyo', label: 'Tokyo (Standard JP)', fxMult: 152, expat: false },
    { slug: 'san-francisco', label: 'San Francisco (Baseline)', fxMult: 1, expat: false }
  ]

  const rows = destinations.map(d => {
    const city = getCityBySlug(d.slug)!
    const snap = buildCitySnapshot(city, Math.round(usdSalary * d.fxMult), DEFAULT_LIFESTYLE, {
      expatTaxRegime: d.expat
    })
    return [
      d.label,
      `${(snap.tax.effectiveTaxRate * 100).toFixed(1)}%`,
      formatMoney(snap.netMonthlyUsd, 'USD'),
      formatMoney(snap.expenses.totalMonthlyUsd, 'USD'),
      `${formatMoney(snap.monthlySavingsUsd, 'USD')}/mo`,
      formatMoney(snap.fiveYearSavingsUsd, 'USD')
    ]
  })

  return {
    caption: 'Keeping a $150,000 USD Remote Income Across 7 Popular Geo-Arbitrage Hubs (2026)',
    headers: ['Destination & Tax Rule', 'Effective Tax', 'Net Pay (USD/mo)', 'Living Cost (USD/mo)', 'Monthly Savings', '5-Year Total Savings'],
    rows
  }
}

export const RELOCATION_GUIDES: RelocationGuide[] = [
  {
    slug: 'best-cities-for-tech-savings-2026',
    category: 'rankings',
    readingMinutes: 6,
    updatedAt: '2026-12-31',
    featuredPairs: [
      { from: 'san-francisco', to: 'zurich' },
      { from: 'london', to: 'dubai' },
      { from: 'san-francisco', to: 'tokyo' },
      { from: 'shanghai', to: 'singapore' }
    ],
    affiliateFromSlug: 'san-francisco',
    affiliateToSlug: 'zurich',
    titles: {
      en: '2026 Global Net Savings Ranking: All 30 Cities Ranked by Real Take-Home & Savings',
      ja: '2026年 世界30都市「手取り＆実質貯蓄額」完全ランキング',
      de: 'Globales Sparquoten-Ranking 2026: Alle 30 Weltstädte nach realem Netto & Ersparnis',
      fr: 'Classement mondial 2026 : les 30 villes où l’on épargne le plus après impôts',
      es: 'Ranking global de ahorro neto 2026: las 30 ciudades con mayor poder adquisitivo real',
      ko: '2026년 글로벌 30개 도시 세후 실수령액 및 실질 저축액 순위',
      zh: '2026 全球 30 大热门城市税后实得与真实储蓄力排行榜'
    },
    descriptions: {
      en: 'Data-driven 2026 ranking of 30 major tech and finance hubs comparing deterministic after-tax salary, rent, living expenses, and monthly USD net savings.',
      ja: '世界30の主要都市における2026年最新税率・家賃・生活費控除後の月間USD実質貯蓄額を確定アルゴリズムで比較ランキング。',
      de: 'Datenbasierter Vergleich aller 30 globalen Tech- und Finanzmetropolen 2026 nach effektivem Steuersatz, Miete und monatlicher Sparquote in USD.',
      fr: 'Classement déterministe 2026 de 30 métropoles mondiales selon le salaire net, le loyer et la capacité d’épargne mensuelle en USD.',
      es: 'Ranking 2026 de 30 ciudades globales comparando salario neto, impuestos, alquiler y ahorro mensual real en USD.',
      ko: '2026년 공식 세율표와 생활비 기준으로 전 세계 30개 주요 도시의 월간 실질 저축액(USD)을 정밀 비교한 순위입니다.',
      zh: '基于 2026 年各国官方税率表与权威生活成本基准，横向对比全球 30 座核心城市的真实税后净结余与五年财富差距。'
    },
    executiveSummary: {
      en: 'Headline gross pay misleads relocating professionals by 30%–55%. When statutory taxes, social caps, and city-center housing are subtracted, zero-state-tax US hubs (Seattle, Austin, Miami), Zurich, Singapore, and Dubai dominate net monthly USD savings.',
      ja: '額面年収だけで海外転職先を選ぶと30%〜55%の誤差が生じます。税金・社会保険・都心家賃を控除すると、米国無州税都市・チューリッヒ・シンガポール・ドバイが月間貯蓄力で圧倒します。',
      de: 'Bruttogehälter täuschen oft um 30%–55%. Nach Steuern, Sozialabgaben und Miete führen US-Städte ohne Einkommensteuer, Zürich, Singapur und Dubai beim realen monatlichen Sparen.',
      fr: 'Le salaire brut peut tromper de 30% à 55%. Après impôts, cotisations et loyer, Zurich, Singapour, Dubaï et les hubs américains sans impôt d’État dominent l’épargne nette.',
      es: 'El salario bruto puede distorsionar la realidad entre un 30% y 55%. Tras impuestos y vivienda, Zúrich, Singapur, Dubái y ciudades de EE. UU. sin impuesto estatal lideran el ahorro mensual.',
      ko: '세전 연봉만 비교하면 실제 저축 여력과 30%~55% 차이가 납니다. 세금·사회보험·주거비를 공제한 실질 월간 저축액에서는 미국 무주세 도시, 취리히, 싱가포르, 두바이가 최상위권을 차지합니다.',
      zh: '只看税前总包极易产生 30%–55% 的购买力幻觉。扣除各国个税、社保封顶与市中心房租后，美国免州税城市（西雅图/奥斯汀/迈阿密）、苏黎世、新加坡与迪拜稳居月度净储蓄第一梯队。'
    },
    sections: [
      {
        heading: 'The Complete 30-City 2026 Purchasing Power & Savings Table',
        paragraphs: [
          'Most cost-of-living lists fail because they compare grocery baskets without calculating progressive income taxes or employee social security caps. A €95,000 offer in Berlin and a £95,000 offer in London look similar on paper, yet yield dramatically different monthly savings than AED 380,000 in Dubai or CHF 150,000 in Zurich.',
          'The table below runs every single city in CityNetPay through our deterministic 2026 tax engine at each city’s mid-to-senior professional benchmark salary (single filer, 1-bedroom city-center apartment, ECB reference FX rates) and ranks them by true monthly disposable savings in USD.'
        ],
        table: buildGlobal30CityRankingTable()
      },
      {
        heading: 'Why High-Gross Cities Often Lose on Real Wealth Accumulation',
        paragraphs: [
          'Three structural factors separate top wealth-building hubs from "salary trap" cities: (1) combined marginal tax + social security cliffs (e.g., UK £100k 62% marginal zone, Germany/France 40%+ combined deductions, California/NYC layered state and municipal income taxes), (2) housing share of net income (London, Dublin, New York, and San Francisco regularly absorb 35%–48% of single-earner take-home pay), and (3) inbound expat tax regimes that legally slash effective rates by 10–18 percentage points.',
          'Before accepting any international transfer or remote relocation package, click any pair below to plug in your exact offer, household size, and local apartment quote.'
        ]
      }
    ],
    keyTakeaways: [
      'Zero-tax or low-tax hubs (Dubai, Singapore EP, Hong Kong, Zurich, Seattle, Austin, Miami) convert 35%–55% of gross income into real disposable savings.',
      'Western European capitals offer strong public healthcare and transit, but standard marginal tax rates make expat regimes (Netherlands 30% ruling, Spain Beckham Law, Portugal IFICI) decisive for net savings.',
      'Over a 5-year career horizon, a $1,800/month savings gap compounds to over $108,000 in principal before investment returns.'
    ]
  },
  {
    slug: 'us-zero-income-tax-states-2026',
    category: 'us-tax',
    readingMinutes: 5,
    updatedAt: '2026-12-31',
    featuredPairs: [
      { from: 'san-francisco', to: 'austin' },
      { from: 'new-york', to: 'miami' },
      { from: 'san-francisco', to: 'seattle' },
      { from: 'boston', to: 'miami' }
    ],
    affiliateFromSlug: 'new-york',
    affiliateToSlug: 'miami',
    titles: {
      en: 'US Zero-Income-Tax States in 2026: California & NYC vs Texas, Florida & Washington',
      ja: '2026年 米国「州所得税0%」移住シミュレーション：NY・SF vs テキサス・フロリダ・シアトル',
      de: 'US-Bundesstaaten ohne Einkommensteuer 2026: Kalifornien & NYC vs. Texas, Florida & Washington',
      fr: 'États américains sans impôt sur le revenu en 2026 : Californie & NYC vs Texas, Floride & Washington',
      es: 'Estados de EE. UU. sin impuesto estatal en 2026: California y NYC vs Texas, Florida y Washington',
      ko: '2026년 미국 주 소득세 0% 도시 비교: 캘리포니아·뉴욕 vs 텍사스·플로리다·시애틀',
      zh: '2026 美国免州税城市搬迁精算：加州/纽约 vs 德州奥斯汀、佛州迈阿密、华州西雅图'
    },
    descriptions: {
      en: 'Exact 2026 federal, FICA, state, and NYC local tax breakdown comparing $100k–$400k salaries across San Francisco, NYC, Boston, Chicago, Austin, Miami, and Seattle.',
      ja: '米国主要7都市で年収10万〜40万ドルの連邦税・FICA・州税・市税を精密比較。無州税都市へ移住した場合の5年間資産差を可視化。',
      de: 'Exakte 2026er Berechnung von Bundes-, FICA-, Staats- und Lokalsteuern für Gehälter von $100k bis $400k in 7 US-Metropolen.',
      fr: 'Calcul exact 2026 des impôts fédéraux, FICA et d’État pour des salaires de 100k$ à 400k$ dans 7 grandes villes américaines.',
      es: 'Comparativa fiscal exacta 2026 entre California, Nueva York, Boston, Chicago, Texas, Florida y Washington para salarios de $100k a $400k.',
      ko: '연봉 10만~40만 달러 구간에서 샌프란시스코·뉴욕·보스턴·시카고와 오스틴·마이애미·시애틀의 실수령액 및 5년 저축 차이를 계산합니다.',
      zh: '精确对比年薪 10 万至 40 万美元在旧金山、纽约、波士顿、芝加哥与奥斯汀、迈阿密、西雅图的联邦税、州税、市税与 5 年净储蓄差额。'
    },
    executiveSummary: {
      en: 'Relocating a $175,000–$250,000 remote or corporate salary from San Francisco or New York City to Austin, Miami, or Seattle typically saves $14,000–$32,000 per year in state/local taxes alone—and over $150,000 across 5 years once lower rent is included.',
      ja: '年収17.5万〜25万ドルをSFやNYからオースティン・マイアミ・シアトルへ移すと、州税・市税だけで年間1.4万〜3.2万ドル、家賃差込みで5年間に15万ドル以上の差が生まれます。',
      de: 'Ein Umzug mit $175k–$250k Gehalt von SF oder NYC nach Austin, Miami oder Seattle spart allein $14k–$32k jährlich an Steuern und über $150k in 5 Jahren inkl. Miete.',
      fr: 'Déplacer un salaire de 175k$–250k$ de SF ou NYC vers Austin, Miami ou Seattle permet d’économiser 14k$ à 32k$/an d’impôts et plus de 150k$ sur 5 ans avec le loyer.',
      es: 'Mudar un salario de $175k–$250k desde SF o NYC a Austin, Miami o Seattle ahorra $14k–$32k al año solo en impuestos y más de $150k en 5 años con el alquiler.',
      ko: '연봉 17.5만~25만 달러를 샌프란시스코·뉴욕에서 오스틴·마이애미·시애틀로 옮기면 세금만 연 1.4만~3.2만 달러, 주거비 포함 5년간 15만 달러 이상 절약됩니다.',
      zh: '把 17.5 万–25 万美元年薪从旧金山或纽约搬到奥斯汀、迈阿密或西雅图，仅州税/市税每年就能省下 1.4 万–3.2 万美元，叠加房租差价 5 年多攒 15 万美元以上。'
    },
    sections: [
      {
        heading: '2026 Take-Home Pay Matrix: High-Tax vs Zero-State-Tax US Hubs',
        paragraphs: [
          'Every US employee pays identical federal income tax brackets and FICA payroll taxes (6.2% Social Security capped at $176,100 plus 1.45% Medicare and 0.9% Additional Medicare above $200,000). The dramatic spread in take-home pay comes entirely from state income taxes, mandatory state disability/paid-leave payroll deductions, and city-level surtaxes like New York City’s 3.078%–3.876% resident tax.',
          'At $250,000 gross, California’s progressive brackets plus uncapped 1.2% CA SDI leave you taking home nearly $25,000 less per year than an identical $250,000 earner in Austin or Miami.'
        ],
        table: buildUsStatesComparisonTable()
      },
      {
        heading: 'What Happens When You Keep the Same Salary (or Take a Geo-Adjusted Pay Cut)?',
        paragraphs: [
          'Many tech and finance employers apply a 10%–15% geographic pay adjustment when employees relocate from San Francisco or Manhattan to Austin or Miami. The critical question is: how big of a nominal pay cut can you accept and STILL come out ahead financially?',
          'The table below shows both your 5-year wealth gain if you retain your current gross salary AND the exact break-even salary required in the destination city to match your current monthly USD savings.'
        ],
        table: buildUsRelocationSavingsTable()
      }
    ],
    keyTakeaways: [
      'Even with a 10%–15% employer geo-pay cut, moving from NYC or San Francisco to Austin or Miami frequently increases monthly net savings.',
      'Seattle gives you 0% state income tax while keeping West Coast Big Tech compensation bands (watch Washington’s WA Cares 0.58% payroll tax and 7% capital gains tax on >$270k stock gains).',
      'Always verify employer RSU/equity vesting state-sourcing rules before changing tax residency mid-year.'
    ]
  },
  {
    slug: 'europe-expat-tax-regimes-2026',
    category: 'europe-expat',
    readingMinutes: 6,
    updatedAt: '2026-12-31',
    featuredPairs: [
      { from: 'london', to: 'amsterdam' },
      { from: 'berlin', to: 'zurich' },
      { from: 'paris', to: 'madrid' },
      { from: 'london', to: 'lisbon' }
    ],
    affiliateFromSlug: 'london',
    affiliateToSlug: 'amsterdam',
    titles: {
      en: 'Europe Expat Tax Regimes 2026: Netherlands 30% Ruling vs Spain Beckham Law vs Portugal IFICI',
      ja: '2026年 欧州駐在員優遇税制の徹底比較：オランダ30%ルール vs スペイン・ベッカム法 vs ポルトガルIFICI',
      de: 'Expat-Steuervorteile in Europa 2026: Niederlande 30%-Regelung vs. Spanien Beckham Law vs. Portugal IFICI',
      fr: 'Régimes fiscaux expatriés en Europe 2026 : 30% Ruling (Pays-Bas), Loi Beckham (Espagne) et IFICI (Portugal)',
      es: 'Regímenes fiscales para expatriados en Europa 2026: 30% Ruling (Países Bajos), Ley Beckham (España) e IFICI (Portugal)',
      ko: '2026년 유럽 외국인 세제 혜택 비교: 네덜란드 30% 룰링 vs 스페인 베컴법 vs 포르투갈 IFICI',
      zh: '2026 欧洲外籍税收优惠深度对比：荷兰 30% 豁免 vs 西班牙贝克汉姆法 vs 葡萄牙 IFICI'
    },
    descriptions: {
      en: 'Compare €100,000 take-home pay across Amsterdam, Madrid, Barcelona, Lisbon, Berlin, Paris, and Dublin with and without 2026 inbound expat tax regimes.',
      ja: '年俸10万ユーロを欧州主要都市で受け取った場合の手取り額を、通常税率と各種駐在員優遇税制（30%ルール/ベッカム法/IFICI）で徹底比較。',
      de: 'Vergleichen Sie das Nettogehalt bei 100.000 € brutto in Amsterdam, Madrid, Lissabon, Berlin, Paris und Dublin mit und ohne Expat-Steuerregelung.',
      fr: 'Comparez le salaire net pour 100 000 € brut à Amsterdam, Madrid, Lisbonne, Berlin, Paris et Dublin avec et sans régime expatrié 2026.',
      es: 'Compara el salario neto de 100.000 € brutos en Ámsterdam, Madrid, Lisboa, Berlín, París y Dublín con y sin regímenes fiscales de expatriados.',
      ko: '연봉 10만 유로 기준 암스테르담·마드리드·리스본·베를린·파리·더블린의 일반 세율과 외국인 특례 세율 실수령액을 비교합니다.',
      zh: '以 10 万欧元标准年薪实测阿姆斯特丹、马德里、巴塞罗那、里斯本、柏林、巴黎与都柏林的普通税率与外籍税收优惠到手差距。'
    },
    executiveSummary: {
      en: 'On a €100,000 European tech offer, qualifying for an inbound expat tax regime (Netherlands 30% ruling, Spain’s 24% Beckham Law, or Portugal’s 20% IFICI) boosts your annual net pay by €8,000 to €14,500 compared with standard local progressive rates in Germany, France, or Ireland.',
      ja: '年俸10万ユーロの欧州オファーでは、オランダ30%ルール・スペインのベッカム法（一律24%）・ポルトガルIFICI（一律20%）の適用により、ドイツ・フランス・アイルランド比で年間8,000〜14,500ユーロ手取りが増えます。',
      de: 'Bei 100.000 € Bruttogehalt in Europa steigert eine Expat-Regelung (NL 30%-Regelung, ES Beckham Law 24%, PT IFICI 20%) das jährliche Netto um 8.000 € bis 14.500 € gegenüber Deutschland oder Frankreich.',
      fr: 'Pour un salaire de 100 000 € en Europe, un régime expatrié (30% Ruling, Loi Beckham ou IFICI) augmente le revenu net annuel de 8 000 € à 14 500 € face aux barèmes standards.',
      es: 'Con un salario de 100.000 € en Europa, acogerse a la Ley Beckham (24%), al 30% Ruling neerlandés o al IFICI portugués (20%) añade entre 8.000 € y 14.500 € netos al año.',
      ko: '유럽 연봉 10만 유로 기준으로 네덜란드 30% 룰링·스페인 베컴법(24%)·포르투갈 IFICI(20%) 적용 시 독일·프랑스·아일랜드 일반 세율 대비 연간 8,000~14,500유로를 더 실수령합니다.',
      zh: '同样拿 10 万欧元年薪，若符合荷兰 30% 豁免、西班牙 24% 贝克汉姆法或葡萄牙 20% IFICI 资格，每年税后净收入比德国、法国或爱尔兰普通税率高出 8,000 至 14,500 欧元。'
    },
    sections: [
      {
        heading: '€100,000 Gross Across 9 European Tax Regimes (2026 Exact Math)',
        paragraphs: [
          'Standard Western European tax systems combine high progressive income tax (42%–50%) with uncapped or high-ceiling employee social security contributions. However, several EU countries operate statutory inbound talent regimes designed explicitly to attract international engineers, researchers, and executives.',
          'The table below runs an identical €100,000 gross salary through CityNetPay’s 2026 European tax engine across 9 scenarios.'
        ],
        table: buildEuropeExpatTable()
      },
      {
        heading: 'Eligibility Rules & Traps to Check Before Signing',
        paragraphs: [
          'Netherlands 30% Ruling: Requires recruitment from outside the Netherlands (>150 km from the Dutch border for 16 of the prior 24 months) and meeting the statutory minimum taxable salary threshold. Remember the WNT cap (~€246,000) and the 5-year duration limit.',
          'Spain Beckham Law (Ley Beckham): Flat 24% tax on Spanish-source employment income up to €600,000 for up to 6 tax years, provided you have not been a Spanish tax resident during the previous 5 years and move under a qualifying work contract or director role.',
          'Portugal IFICI (NHR 2.0): Replaces legacy NHR with a flat 20% IRS rate (plus 11% social security) for up to 10 years, strictly targeted at qualifying scientific, R&D, certified startup, and high-value technical professions.'
        ]
      }
    ],
    keyTakeaways: [
      'Spain’s Beckham Law and Portugal’s IFICI deliver both low flat income tax (24%/20%) AND significantly lower apartment rents than London, Amsterdam, or Paris.',
      'Ireland’s 52.1% combined marginal band (40% IT + 8% USC + 4.1% PRSI) triggers at just €70,044—making Dublin one of Europe’s heaviest tax burdens for senior earners.',
      'Use CityNetPay’s Expat Tax Regime checkbox on any Amsterdam, Madrid, Barcelona, or Lisbon page to toggle standard vs special tax rates live.'
    ]
  },
  {
    slug: 'uk-100k-tax-trap-and-relocation-2026',
    category: 'uk-tax',
    readingMinutes: 5,
    updatedAt: '2026-12-31',
    featuredPairs: [
      { from: 'london', to: 'dubai' },
      { from: 'london', to: 'zurich' },
      { from: 'london', to: 'singapore' },
      { from: 'london', to: 'amsterdam' }
    ],
    affiliateFromSlug: 'london',
    affiliateToSlug: 'dubai',
    titles: {
      en: 'The UK £100k–£125,140 62% Tax Trap (2026) & Equivalent Offers in Dubai, Zurich & Singapore',
      ja: '英国「年収10万ポンドの罠（限界税率62%）」とドバイ・チューリッヒ・シンガポール同等年収比較',
      de: 'Die britische £100k-Steuerfalle (62% Grenzsteuersatz) & Vergleich mit Dubai, Zürich und Singapur',
      fr: 'Le piège fiscal britannique des 100 000 £ (62% marginal) face à Dubaï, Zurich et Singapour',
      es: 'La trampa fiscal del Reino Unido de £100k (62% marginal) frente a Dubái, Zúrich y Singapur',
      ko: '영국 연봉 10만 파운드 62% 세금 함정 분석 및 두바이·취리히·싱가포르 동일 연봉 비교',
      zh: '2026 英国 £100k–£125,140「62% 边际税率陷阱」精算：伦敦 vs 迪拜、苏黎世、新加坡'
    },
    descriptions: {
      en: 'Understand how HMRC’s Personal Allowance taper creates a 62% marginal tax rate between £100,000 and £125,140, plus exact break-even offers in Dubai, Zurich, and Singapore.',
      ja: '英国HMRCの個人控除段階廃止による£100k〜£125,140区間の62%限界税率を解説し、ドバイ・チューリッヒ・シンガポールでの損益分岐年収を算出。',
      de: 'Wie der britische Freibetragsabbau ab £100.000 einen Grenzsteuersatz von 62% erzeugt – plus Äquivalenzgehälter in Dubai, Zürich und Singapur.',
      fr: 'Comprenez le taux marginal de 62% entre 100 000 £ et 125 140 £ au Royaume-Uni et les salaires équivalents à Dubaï, Zurich et Singapour.',
      es: 'Cómo la reducción de la deducción personal del Reino Unido genera un 62% marginal entre £100k y £125.140, y qué oferta necesitas en Dubái o Zúrich.',
      ko: '영국 £100,000~£125,140 구간의 62% 한계세율 구조를 분석하고 두바이·취리히·싱가포르의 동일 저축 연봉을 제시합니다.',
      zh: '详解英国 HMRC 个人免税额阶梯递减导致的 62% 边际税率陷阱，并精确测算伦敦高薪转战迪拜、苏黎世、新加坡的等效年薪门槛。'
    },
    executiveSummary: {
      en: 'Between £100,000 and £125,140 in England, losing £1 of Personal Allowance for every £2 earned creates an effective 60% income tax + 2% National Insurance = 62% marginal rate. Consequently, a London earner at £120,000 needs a dramatically smaller gross USD-equivalent offer in Dubai or Singapore to save the exact same amount.',
      ja: '英国では年収£100,000〜£125,140の間、個人控除の縮小により実質62%の限界税率が発生します。そのためドバイやシンガポールでは、はるかに低い額面でもロンドンと同等以上の貯蓄が可能です。',
      de: 'Zwischen £100.000 und £125.140 entsteht in England durch den Wegfall des Grundfreibetrags ein realer Grenzsteuersatz von 62%. Dadurch genügen in Dubai oder Singapur deutlich geringere Bruttogehälter.',
      fr: 'Entre 100 000 £ et 125 140 £ au Royaume-Uni, la suppression progressive de l’abattement crée un taux marginal de 62%, rendant Dubaï, Zurich ou Singapour nettement plus efficaces pour épargner.',
      es: 'Entre £100.000 y £125.140 en Reino Unido el tipo marginal real sube al 62%. Por ello, en Dubái o Singapur necesitas un salario bruto mucho menor para ahorrar exactamente lo mismo.',
      ko: '영국에서 연봉 £100,000~£125,140 구간은 개인공제 축소로 실질 한계세율이 62%에 달합니다. 이 때문에 두바이나 싱가포르에서는 훨씬 낮은 세전 연봉으로도 동일한 월 저축액을 달성할 수 있습니다.',
      zh: '在英国年薪 £100,000 至 £125,140 区间，个人免税额每赚 £2 扣 £1，叠加 2% 国民保险形成高达 62% 的隐形边际税率——同等储蓄力在迪拜或新加坡只需低得多的税前年薪。'
    },
    sections: [
      {
        heading: 'How the 62% Marginal Trap Hits London Professionals (2026 Table)',
        paragraphs: [
          'For every £2 of adjusted net income above £100,000, HMRC withdraws £1 of your £12,570 Personal Allowance until it reaches £0 at £125,140. Combined with the 40% Higher Rate and 2% Employee National Insurance, every extra £1,000 raise in that band puts just £380 into your bank account (even less if you hold a Plan 2 student loan or lose UK free childcare hours).',
          'Below is the exact deterministic breakdown from £80,000 to £200,000 in London alongside the equivalent break-even gross salaries required in Dubai, Zurich, and Singapore to match the same monthly USD savings.'
        ],
        table: buildUkTrapTable()
      },
      {
        heading: 'Staying in London vs Relocating: Two Actionable Levers',
        paragraphs: [
          'If you stay in the UK: Salary-sacrificing income between £100,000 and £125,140 into your workplace pension (SIPP) recovers the full 62% marginal relief and restores tax-free childcare eligibility.',
          'If you are weighing an international move: Dubai’s 0% personal income tax and Singapore’s ~8%–11% effective EP tax rate eliminate the cliff entirely—meaning even a laterally priced offer frequently adds £20,000–£35,000/year in real net wealth.'
        ]
      }
    ],
    keyTakeaways: [
      'Between £100k and £125,140 in the UK, keeping £38 out of every £100 earned makes pension salary sacrifice or international relocation unusually high-leverage.',
      'At £115,000 in London, you need far less USD-equivalent gross pay in Dubai or Singapore to achieve identical monthly net savings.',
      'Always factor in UK statutory residence test (SRT) split-year treatment dates before relocating mid-tax-year.'
    ]
  },
  {
    slug: 'moving-to-japan-year-2-resident-tax-2026',
    category: 'apac-relocation',
    readingMinutes: 5,
    updatedAt: '2026-12-31',
    featuredPairs: [
      { from: 'san-francisco', to: 'tokyo' },
      { from: 'tokyo', to: 'singapore' },
      { from: 'shanghai', to: 'tokyo' },
      { from: 'london', to: 'tokyo' }
    ],
    affiliateFromSlug: 'san-francisco',
    affiliateToSlug: 'tokyo',
    titles: {
      en: 'Moving to Tokyo in 2026: The Hidden Year-2 10% Resident Tax Shock & True Net Salary',
      ja: '2026年 東京・大阪の手取り年収完全ガイド：2年目から始まる住民税10%の罠と海外比較',
      de: 'Umzug nach Tokio 2026: Der versteckte 10%-Einwohnersteuer-Schock im 2. Jahr & echtes Netto',
      fr: 'S’installer à Tokyo en 2026 : le choc caché de la taxe de résidence (10%) en année 2',
      es: 'Mudarse a Tokio en 2026: el impacto oculto del impuesto residencial del 10% en el segundo año',
      ko: '2026년 도쿄 취업·이주 가이드: 2년차 주민세 10% 폭탄과 진짜 월 실수령액 계산',
      zh: '2026 赴日（东京/大阪）工作避坑指南：第二年 10% 住民税断崖与真实税后到手实测'
    },
    descriptions: {
      en: 'Why first-year expats in Japan overestimate their net pay, exact Year-1 vs Year-2 Tokyo take-home pay from ¥6M to ¥20M, and San Francisco equivalent offers.',
      ja: '年収600万〜2,000万円の東京における1年目と2年目以降の月間手取り差、住民税10%の仕組み、サンフランシスコ同等年収を正確にシミュレーション。',
      de: 'Warum Expats in Japan ihr erstes Jahresnetto überschätzen: Exakte Berechnung für ¥6M bis ¥20M in Tokio inkl. Einwohnersteuer ab Jahr 2.',
      fr: 'Pourquoi les expatriés au Japon surestiment leur salaire net la première année : tableau exact de 6M¥ à 20M¥ à Tokyo.',
      es: 'Por qué los expatriados en Japón sobreestiman su salario neto el primer año: desglose de ¥6M a ¥20M en Tokio y equivalencia en San Francisco.',
      ko: '일본 취업 1년차와 2년차(주민세 10% 부과)의 월 실수령액 차이를 연봉 600만~2,000만 엔 구간별로 정밀 비교합니다.',
      zh: '拆解赴日工作第一年免住民税导致的现金流错觉，给出 600 万至 2,000 万日元在东京第 1 年 vs 第 2 年真实月到手与旧金山等效薪资对照表。'
    },
    executiveSummary: {
      en: 'New arrivals to Japan pay 0% municipal resident tax (住民税) during Year 1 because it is billed in arrears starting June of Year 2. On a ¥12,000,000 Tokyo offer, that creates a sudden ~¥68,000/month (~¥820,000/year) drop in net pay in Year 2 that catches thousands of expats off guard.',
      ja: '日本への新規移住者は1年目の住民税（約10%）が非課税で、2年目の6月から後払い課税が始まります。年収1,200万円の場合、2年目から毎月約6.8万円（年間約82万円）手取りが減少する点に注意が必要です。',
      de: 'Neuankömmlinge in Japan zahlen im ersten Jahr 0% Einwohnersteuer (Juminzei); ab Juni im zweiten Jahr sinkt das Monatsnetto bei ¥12M plötzlich um ca. ¥68.000/Monat.',
      fr: 'Les nouveaux arrivants au Japon ne paient pas la taxe de résidence (~10%) la première année. À 12M¥ à Tokyo, le salaire net chute brusquement d’environ 68 000 ¥/mois à partir de juin de l’année 2.',
      es: 'Quienes llegan a Japón pagan 0% de impuesto residencial el primer año; a partir de junio del año 2, un salario de ¥12M cae unos ¥68.000 netos al mes.',
      ko: '일본 신규 입국자는 1년차에 주민세(10%)가 부과되지 않고 2년차 6월부터 후불 부과됩니다. 연봉 1,200만 엔 기준 2년차부터 월 실수령액이 약 6.8만 엔 급감합니다.',
      zh: '首次赴日工作第一年无需缴纳 10% 住民税（后付制），次年 6 月起才正式扣缴。以东京 1,200 万日元 Offer 为例，第二年月到手会骤降约 6.8 万日元（全年超 80 万日元），预算必须按第二年口径核算。'
    },
    sections: [
      {
        heading: 'Tokyo Year-1 vs Year-2+ Net Take-Home Table (¥6M to ¥20M)',
        paragraphs: [
          'Japan’s payroll deductions consist of three layers: National Income Tax (5%–45% progressive plus 2.1% reconstruction surtax), capped Shakai Hoken social insurance (Health Insurance + Employee Pension Welfare + Employment Insurance), and the 10% Municipal/Prefectural Resident Tax (Juminzei).',
          'Because Resident Tax is assessed on January 1 of the following year and collected from June through May, your Year-1 payslips look artificially generous. CityNetPay always models the steady-state Year-2+ burden so you never sign an unaffordable Tokyo apartment lease.'
        ],
        table: buildJapanTable()
      },
      {
        heading: 'How Tokyo Competes on Purchasing Power Despite a Weak Yen',
        paragraphs: [
          'While nominal USD salaries in Tokyo look much smaller than San Francisco or New York, Tokyo’s remarkably reasonable apartment rents (~¥165,000/month for a modern central 1LDK/1K), world-class rail transit, and affordable dining mean a ¥12,000,000–¥15,000,000 Tokyo offer delivers a lifestyle that often requires $145,000–$180,000+ in California.',
          'Tip for expats leaving Japan: If you depart Japan permanently before January 1, you avoid the next year’s resident tax assessment on that calendar year’s income—consult a Japanese tax accountant (zeirishi) for departure timing and pension lump-sum withdrawal rules.'
        ]
      }
    ],
    keyTakeaways: [
      'Always budget Tokyo rent and savings using Year-2+ net take-home pay (after the 10% Resident Tax starts), never Year-1 paychecks.',
      'Japan’s Shakai Hoken pension cap (around ¥650k/month standard remuneration) slows effective tax rate growth slightly at higher tech salaries.',
      'Use multi-currency transfer tools (like Wise) rather than legacy Japanese bank wires when moving USD/EUR savings into JPY rent key-money (reikin/shikikin).'
    ]
  },
  {
    slug: 'singapore-vs-hong-kong-vs-dubai-tax-2026',
    category: 'low-tax-hubs',
    readingMinutes: 6,
    updatedAt: '2026-12-31',
    featuredPairs: [
      { from: 'singapore', to: 'dubai' },
      { from: 'hong-kong', to: 'singapore' },
      { from: 'london', to: 'dubai' },
      { from: 'shanghai', to: 'singapore' }
    ],
    affiliateFromSlug: 'singapore',
    affiliateToSlug: 'dubai',
    titles: {
      en: 'Dubai vs Singapore vs Hong Kong (2026): Which Low-Tax Hub Maximizes Real Savings?',
      ja: '2026年 低税率ハブ頂上決戦：ドバイ（所得税0%）vs シンガポール vs 香港 実質貯蓄比較',
      de: 'Dubai vs. Singapur vs. Hongkong 2026: Welcher Niedrigsteuer-Hub bietet die höchste Sparquote?',
      fr: 'Dubaï vs Singapour vs Hong Kong (2026) : quel hub à faible fiscalité maximise votre épargne ?',
      es: 'Dubái vs Singapur vs Hong Kong (2026): ¿qué hub de bajos impuestos ahorra más dinero real?',
      ko: '2026년 저세율 글로벌 허브 비교: 두바이(0%) vs 싱가포르(EP) vs 홍콩(15% 상한)',
      zh: '2026 全球三大低税财富中心终极对决：迪拜（0%税）vs 新加坡（EP）vs 香港（15%封顶）'
    },
    descriptions: {
      en: 'Head-to-head 2026 tax and rent breakdown comparing Dubai (0% PIT), Singapore EP (0% CPF), Hong Kong (15% cap), and Zurich at $100k–$300k USD equivalent salaries.',
      ja: '年収10万〜30万USD相当でドバイ・シンガポール・香港・チューリッヒの実効税率・家賃・月間貯蓄額を完全比較。',
      de: 'Direkter Vergleich 2026 von Dubai (0% ESt), Singapur (EP), Hongkong (15% Cap) und Zürich für Einkommen von $100k bis $300k.',
      fr: 'Comparatif chiffré 2026 entre Dubaï (0%), Singapour (EP), Hong Kong (plafond 15%) et Zurich entre 100k$ et 300k$.',
      es: 'Comparativa 2026 entre Dubái, Singapur, Hong Kong y Zúrich en impuestos reales, alquiler y ahorro mensual neto.',
      ko: '연봉 10만~30만 달러 기준 두바이·싱가포르·홍콩·취리히의 세후 실수령액과 월 저축액을 정밀 비교합니다.',
      zh: '在 10 万至 30 万美元等效年薪区间，逐项对比迪拜、新加坡、香港、苏黎世的真实税率、房租与月度净储蓄。'
    },
    executiveSummary: {
      en: 'At $150k–$300k USD equivalent pay, Dubai (0% personal tax), Singapore (EP expats pay ~7%–13% tax & 0% CPF), and Hong Kong (capped at 15% standard rate + HK$18k MPF) leave professionals with $35,000–$75,000 more annual net cash than London or San Francisco.',
      ja: '年収15万〜30万USD帯では、ドバイ（0%）、シンガポールEP（実効7〜13%）、香港（標準税率15%上限）が、ロンドンやSF比で年間3.5万〜7.5万ドル多くの手取りを生み出します。',
      de: 'Bei $150k–$300k Äquivalenzgehalt bleiben in Dubai, Singapur (EP) und Hongkong jährlich $35k–$75k mehr Netto-Cash übrig als in London oder San Francisco.',
      fr: 'Entre 150k$ et 300k$, Dubaï, Singapour (EP) et Hong Kong dégagent 35k$ à 75k$/an d’épargne nette supplémentaire par rapport à Londres ou San Francisco.',
      es: 'Con ingresos equivalentes de $150k–$300k, Dubái, Singapur y Hong Kong generan $35k–$75k más al año en efectivo neto frente a Londres o San Francisco.',
      ko: '연봉 15만~30만 달러 구간에서 두바이·싱가포르·홍콩은 런던이나 샌프란시스코보다 연간 3.5만~7.5만 달러 더 많은 가처분 현금을 남깁니다.',
      zh: '在 15 万至 30 万美元年薪区间，迪拜（0%个税）、新加坡（EP免CPF，综合税率约 7%–13%）与香港（15% 标准税率封顶）每年比伦敦或旧金山多留存 3.5 万–7.5 万美元纯现金。'
    },
    sections: [
      {
        heading: 'Dubai vs Singapore vs Hong Kong vs Zurich ($100k–$300k USD Equivalent)',
        paragraphs: [
          'Tax rate alone never tells the full story: Singapore and Hong Kong command steep central apartment rents, while Dubai adds annual housing-lease lump-sum cheques, private schooling costs for families, and mandatory private health insurance.',
          'The live table below compares identical USD-equivalent compensation packages across the world’s top low-tax hubs against London and San Francisco baselines.'
        ],
        table: buildLowTaxHubsTable()
      },
      {
        heading: 'Choosing Between the Big Three in 2026',
        paragraphs: [
          'Dubai wins decisively on raw cash accumulation above $150k/year—especially for singles and couples with USD/AED-pegged compensation—because 0% personal income tax scales without a ceiling.',
          'Singapore offers unmatched APAC corporate career density and stable low progressive tax (~7%–12% for Employment Pass holders), while Hong Kong remains Asia’s premier finance hub with a hard 15% salaries-tax cap and fast Mainland China connectivity.'
        ]
      }
    ],
    keyTakeaways: [
      'US citizens relocating to Dubai, Singapore, or Hong Kong must still file US federal taxes (Foreign Earned Income Exclusion covers ~$130k+ plus housing exclusion).',
      'In Singapore, Permanent Residents (PR) and citizens contribute 20% of capped salary to CPF, whereas Employment Pass (EP) expats pay 0% CPF.',
      'Rent negotiation matters most in Singapore and Hong Kong: moving 20 minutes outside the CBD frequently adds $1,000–$1,400/month straight to savings.'
    ]
  },
  {
    slug: 'germany-vs-switzerland-salary-2026',
    category: 'europe-expat',
    readingMinutes: 5,
    updatedAt: '2026-12-31',
    featuredPairs: [
      { from: 'berlin', to: 'zurich' },
      { from: 'munich', to: 'zurich' },
      { from: 'paris', to: 'zurich' },
      { from: 'amsterdam', to: 'zurich' }
    ],
    affiliateFromSlug: 'munich',
    affiliateToSlug: 'zurich',
    titles: {
      en: 'Germany vs Switzerland Salary 2026: Munich & Berlin (€) vs Zurich (CHF) Real Savings',
      ja: '2026年 ドイツ vs スイス年収比較：ベルリン・ミュンヘンとチューリッヒの実質貯蓄差',
      de: 'Deutschland vs. Schweiz Gehalt 2026: München & Berlin (€) vs. Zürich (CHF) Netto & Sparen',
      fr: 'Allemagne vs Suisse en 2026 : salaire net et pouvoir d’achat à Berlin, Munich et Zurich',
      es: 'Alemania vs Suiza 2026: salario neto real y ahorro mensual en Berlín, Múnich y Zúrich',
      ko: '2026년 독일 vs 스위스 연봉 비교: 뮌헨·베를린(EUR) vs 취리히(CHF) 실질 저축액',
      zh: '2026 德国 vs 瑞士跳槽精算：柏林/慕尼黑（欧元）对比苏黎世（瑞郎）5 年净资产差距'
    },
    descriptions: {
      en: 'Exact 2026 German (§32a EStG + social caps) vs Swiss Zurich (Direct Federal + Cantonal + KVG) comparison showing why Zurich still wins on 5-year savings despite high prices.',
      ja: 'ドイツの所得税・社会保険とスイス・チューリッヒの連邦税・州税・KVG保険を精算し、物価高を差し引いた5年間資産差を検証。',
      de: 'Exakter Vergleich 2026 von deutschem Steuer- und Sozialabgabensystem (§32a EStG) mit Zürich (Steuern + KVG + Miete) über 5 Jahre.',
      fr: 'Comparaison fiscale exacte 2026 entre l’Allemagne et le canton de Zurich : pourquoi Zurich reste largement en tête sur l’épargne sur 5 ans.',
      es: 'Comparativa fiscal exacta 2026 entre Alemania y Zúrich (Suiza), demostrando la ventaja real de ahorro en 5 años pese al alto costo de vida.',
      ko: '독일 뮌헨·베를린의 높은 세율과 스위스 취리히의 높은 물가를 모두 반영해 5년 누적 저축액 차이를 계산합니다.',
      zh: '用 2026 德国 §32a 税表与苏黎世联邦+州税精确对比：即便算上瑞士高房租和强制医保 KVG，5 年净储蓄仍拉开惊人差距。'
    },
    executiveSummary: {
      en: 'Despite Zurich’s famously high rents, dining costs, and mandatory private health insurance (KVG), the combination of 40%–55% higher gross CHF salaries and an ~18%–24% effective Zurich tax rate (vs ~39%–44% in Germany) puts Zurich professionals $1,500–$3,200/month ahead in real net savings.',
      ja: 'チューリッヒは家賃や外食費・民間健康保険（KVG）が高額ですが、額面年収がドイツ比40〜55%高く実効税率も約18〜24%（ドイツは約39〜44%）のため、毎月$1,500〜$3,200多く貯蓄できます。',
      de: 'Trotz hoher Mieten, Restaurantpreise und obligatorischer Krankenkasse (KVG) sparen Fachkräfte in Zürich dank 40%–55% höherer Bruttogehälter und nur ~18%–24% Abgabenquote (vs. ~39%–44% in Deutschland) monatlich $1.500–$3.200 mehr.',
      fr: 'Malgré les loyers et l’assurance maladie (LAMal/KVG) élevés à Zurich, des salaires bruts 40%–55% supérieurs et une fiscalité autour de 18%–24% permettent d’épargner 1 500 $ à 3 200 $/mois de plus qu’en Allemagne.',
      es: 'A pesar de los altos alquileres y el seguro médico (KVG) en Zúrich, salarios un 40%–55% más altos e impuestos efectivos de ~18%–24% generan entre $1.500 y $3.200/mes más de ahorro que en Alemania.',
      ko: '취리히는 높은 월세와 의무 건강보험(KVG)에도 불구하고 독일보다 40~55% 높은 연봉과 낮은 실효세율(18~24% vs 39~44%) 덕분에 매월 $1,500~$3,200 더 저축할 수 있습니다.',
      zh: '尽管苏黎世房租、餐饮与强制私人医保（KVG）昂贵，但瑞郎总包普遍比德国高 40%–55%、综合税率仅约 18%–24%（德国约 39%–44%），实际每月多攒 \$1,500–\$3,200。'
    },
    sections: [
      {
        heading: 'Munich (Germany) vs Zurich (Switzerland) Across 5 Career Tiers',
        paragraphs: [
          'The most common objection to moving from Berlin or Munich to Zurich is: "Everything in Switzerland costs twice as much." That is true for restaurants and childcare—but NOT for international travel, ETF investments, electronics, or mortgage down payments saved in hard Swiss Francs.',
          'Because Swiss taxes stay remarkably low while German single earners (Steuerklasse I) hit ~42% combined tax + social deductions early, Zurich dominates long-term net worth accumulation—especially for singles and dual-income couples without daycare costs.'
        ],
        table: buildDachComparisonTable()
      },
      {
        heading: 'The One Catch: Swiss Childcare Costs for Young Families',
        paragraphs: [
          'If you have young children needing full-time daycare (Kita), Zurich daycare costs CHF 2,200–CHF 3,000/month per child, whereas Berlin offers heavily subsidized Kita fees. Always switch CityNetPay’s Household toggle to "Family" and check "Include Childcare" before signing a Swiss family offer.'
        ]
      }
    ],
    keyTakeaways: [
      'For single earners and DINK couples, moving from Munich or Berlin to Zurich routinely adds $100,000–$180,000 in 5-year savings.',
      'Swiss mandatory health insurance (KVG, ~CHF 400–500/mo) is paid post-tax and already modeled inside CityNetPay’s Zurich living costs.',
      'Families with 2+ daycare-age children should check total net savings after CHF 2,500+/mo Kita costs using our Family toggle.'
    ]
  },
  {
    slug: 'canada-vs-us-tech-salary-2026',
    category: 'us-tax',
    readingMinutes: 5,
    updatedAt: '2026-12-31',
    featuredPairs: [
      { from: 'toronto', to: 'seattle' },
      { from: 'toronto', to: 'new-york' },
      { from: 'vancouver', to: 'seattle' },
      { from: 'toronto', to: 'austin' }
    ],
    affiliateFromSlug: 'toronto',
    affiliateToSlug: 'seattle',
    titles: {
      en: 'Canada vs US Tech Salaries 2026: Toronto & Vancouver (CAD) vs Seattle, NYC & Austin (USD)',
      ja: '2026年 カナダ vs 米国テック年収比較：トロント・バンクーバー vs シアトル・NY・オースティン',
      de: 'Kanada vs. USA Tech-Gehälter 2026: Toronto & Vancouver (CAD) vs. Seattle, NYC & Austin (USD)',
      fr: 'Salaires Tech Canada vs États-Unis 2026 : Toronto & Vancouver vs Seattle, NYC & Austin',
      es: 'Salarios Tech Canadá vs EE. UU. 2026: Toronto y Vancouver (CAD) vs Seattle, NYC y Austin (USD)',
      ko: '2026년 캐나다 vs 미국 테크 연봉 비교: 토론토·밴쿠버(CAD) vs 시애틀·뉴욕·오스틴(USD)',
      zh: '2026 加拿大南下美国精算：多伦多/温哥华（加元）vs 西雅图、纽约、奥斯汀（美元）真实财富差'
    },
    descriptions: {
      en: 'Exact 2026 Canada (Federal + ON/BC + CPP/EI) vs US (Federal + FICA + State) comparison quantifying the TN-visa compensation and FX gap.',
      ja: 'カナダ（オンタリオ/BC州税+CPP/EI）と米国主要テック都市の2026年手取り・為替差・5年間資産差を定量比較。',
      de: 'Präziser Vergleich 2026 zwischen Kanada (ON/BC) und US-Tech-Hubs inklusive Wechselkurs- und Steuervorteil.',
      fr: 'Calcul exact 2026 de l’écart salarial net entre Toronto/Vancouver et Seattle, NYC ou Austin après impôts et change CAD/USD.',
      es: 'Comparativa fiscal y cambiaria 2026 entre Toronto/Vancouver y los principales hubs tecnológicos de Estados Unidos.',
      ko: '캐나다 토론토·밴쿠버와 미국 시애틀·뉴욕·오스틴의 세금·환율·생활비 반영 5년 자산 격차를 분석합니다.',
      zh: '量化对比加拿大安省/BC省高税率与弱加元叠加美国西雅图/奥斯汀免州税和美元总包带来的 5 年真实财富差距。'
    },
    executiveSummary: {
      en: 'Between higher USD salary bands, the CAD/USD exchange rate, and Ontario/BC top marginal rates exceeding 43%–53%, a Canadian engineer moving from Toronto or Vancouver to Seattle or Austin on a TN/L1 visa frequently increases annual USD net savings by $25,000–$55,000.',
      ja: '米国での高いUSD給与水準・CAD/USD為替差・オンタリオ/BC州の高い所得税率が重なり、トロントやバンクーバーからシアトル・オースティンへ移住すると年間$25,000〜$55,000の貯蓄増になるケースが多発します。',
      de: 'Höhere USD-Gehälter, der CAD/USD-Wechselkurs und kanadische Steuersätze führen beim Wechsel von Toronto oder Vancouver nach Seattle oder Austin oft zu $25k–$55k mehr Ersparnis pro Jahr.',
      fr: 'L’écart de rémunération en USD, le taux CAD/USD et la fiscalité provinciale en Ontario/BC créent souvent un gain d’épargne de 25k$ à 55k$/an en passant de Toronto/Vancouver à Seattle ou Austin.',
      es: 'Los mayores salarios en USD, el tipo de cambio CAD/USD y los impuestos de Ontario/BC generan frecuentemente $25k–$55k extra de ahorro anual al mudarse a Seattle o Austin.',
      ko: '높은 USD 연봉, CAD/USD 환율, 캐나다 주 소득세 격차로 토론토·밴쿠버에서 시애틀·오스틴으로 이직 시 연간 $25,000~$55,000의 저축 증가가 발생합니다.',
      zh: '在美元薪酬包、加元汇率与安省/BC 省高边际税率的三重叠加下，工程师从多伦多/温哥华南下西雅图或奥斯汀，每年净储蓄普遍暴增 \$25,000–\$55,000。'
    },
    sections: [
      {
        heading: 'Toronto & Vancouver vs US Tech Corridors (2026 Exact Math)',
        paragraphs: [
          'Canada’s universal healthcare and family safety net are genuine quality-of-life advantages, yet housing affordability in Toronto and Vancouver now rivals Seattle and exceeds Austin—while Canadian take-home pay is taxed heavily in CAD.',
          'The table below compares realistic 2026 mid-senior software and finance offers across the 6 highest-volume US-Canada relocation corridors.'
        ],
        table: buildCanadaUsTable()
      },
      {
        heading: 'Cross-Border Tax & Currency Checklist for Canadians Moving South',
        paragraphs: [
          'Before departing Canada, review CRA departure tax (deemed disposition on non-registered investments), TFSA taxation under IRS rules (most cross-border CPAs recommend liquidating TFSAs before becoming a US tax resident), and RRSP treaty elections.'
        ]
      }
    ],
    keyTakeaways: [
      'Seattle is just a 2.5-hour drive from Vancouver yet combines 0% state income tax with US Big Tech USD compensation bands.',
      'Even after budgeting for US employer health insurance premiums and deductibles, 5-year savings deltas routinely exceed $150,000–$250,000 USD.',
      'Avoid retail Canadian bank CAD↔USD conversion fees (~2.5% spread) when moving down payments or savings across the border.'
    ]
  },
  {
    slug: 'australia-vs-uk-vs-singapore-2026',
    category: 'apac-relocation',
    readingMinutes: 5,
    updatedAt: '2026-12-31',
    featuredPairs: [
      { from: 'sydney', to: 'london' },
      { from: 'sydney', to: 'singapore' },
      { from: 'melbourne', to: 'london' },
      { from: 'sydney', to: 'dubai' }
    ],
    affiliateFromSlug: 'sydney',
    affiliateToSlug: 'london',
    titles: {
      en: 'Australia vs UK & Singapore 2026: Sydney & Melbourne vs London, Singapore & Dubai',
      ja: '2026年 オーストラリア vs 英国・シンガポール手取り比較：シドニー・メルボルン vs ロンドン',
      de: 'Australien vs. UK & Singapur 2026: Sydney & Melbourne vs. London, Singapur & Dubai',
      fr: 'Australie vs Royaume-Uni & Singapour 2026 : Sydney & Melbourne face à Londres et Dubaï',
      es: 'Australia vs Reino Unido y Singapur 2026: Sídney y Melbourne frente a Londres y Dubái',
      ko: '2026년 호주 vs 영국·싱가포르 연봉 비교: 시드니·멜버른 vs 런던·싱가포르·두바이',
      zh: '2026 澳洲（悉尼/墨尔本）vs 伦敦、新加坡、迪拜税后实得与购房储蓄力对比'
    },
    descriptions: {
      en: 'Compare 2026 Australian Stage 3 tax brackets + Medicare Levy against London (£100k trap), Singapore EP, and Dubai across real housing and living costs.',
      ja: 'オーストラリア最新税率（Stage 3減税・Medicare Levy）とロンドン・シンガポール・ドバイの手取りと生活費を徹底比較。',
      de: 'Vergleich der australischen Steuertarife 2026 (Sydney/Melbourne) mit London, Singapur und Dubai nach Miete und Ersparnis.',
      fr: 'Comparez les salaires nets 2026 à Sydney et Melbourne face à Londres, Singapour et Dubaï après impôts et loyers.',
      es: 'Compara los salarios netos 2026 en Sídney y Melbourne frente a Londres, Singapur y Dubái tras impuestos y alquiler.',
      ko: '호주 시드니·멜버른의 2026년 최신 세율표와 런던·싱가포르·두바이의 세후 실수령액 및 저축액을 비교합니다.',
      zh: '基于 2026 澳洲最新个税与 Medicare Levy，对比悉尼、墨尔本与伦敦、新加坡、迪拜的真实月结余与等效报价。'
    },
    executiveSummary: {
      en: 'Following Australia’s Stage 3 tax cuts, Sydney and Melbourne retain strong lifestyle value versus London—especially avoiding the UK’s £100k 62% marginal cliff—while Singapore and Dubai still pull far ahead on pure 5-year USD cash accumulation.',
      ja: 'オーストラリアのStage 3減税後、シドニーやメルボルンはロンドン（特に£100kの62%税崖）に対して高い競争力を持ちます。一方、純粋な現金貯蓄額ではシンガポールとドバイが大きくリードします。',
      de: 'Nach Australiens Steuerreform schneiden Sydney und Melbourne gegenüber London (inkl. £100k-Steuerfalle) stark ab, während Singapur und Dubai beim reinen Kapitalaufbau führen.',
      fr: 'Après les baisses d’impôts en Australie, Sydney et Melbourne rivalisent avantageusement avec Londres, tandis que Singapour et Dubaï dominent l’accumulation d’épargne nette.',
      es: 'Tras los recortes fiscales en Australia, Sídney y Melbourne superan a Londres en poder adquisitivo real, aunque Singapur y Dubái siguen liderando en ahorro puro.',
      ko: '호주 Stage 3 감세 이후 시드니·멜버른은 런던 대비 경쟁력이 높아졌으나, 순수 현금 저축 속도에서는 싱가포르와 두바이가 크게 앞섭니다.',
      zh: '澳洲 Stage 3 减税后，悉尼与墨尔本对比伦敦（尤其是英国 £100k 62% 税崖）性价比显著提升；但若追求极限现金积累，新加坡与迪拜依然大幅领先。'
    },
    sections: [
      {
        heading: 'Sydney & Melbourne vs Global Relocation Destinations (2026)',
        paragraphs: [
          'Remember one crucial Australian compensation convention: Australian salaries are frequently quoted "plus Superannuation" (currently 11.5%–12% employer contribution into your retirement fund on top of base pay), whereas UK and Singapore offers may package pension differently.',
          'The table below compares cash base-salary take-home pay and living costs across Australia’s top international career moves.'
        ],
        table: buildAustraliaUkSgTable()
      },
      {
        heading: 'London vs Sydney: The Hidden GBP/AUD Factor',
        paragraphs: [
          'Many Australians relocating to London on a Youth Mobility or Skilled Worker visa discover that £85k–£95k in London feels tighter than A$150k in Sydney once Zone 1–2 rents, Council Tax, and UK National Insurance are deducted. However, London remains a global launchpad for Finance/AI roles scaling past £150k+.'
        ]
      }
    ],
    keyTakeaways: [
      'Always verify whether an Australian offer is "Base + 12% Super" or "Total Package Including Super" before comparing against UK or Singapore offers.',
      'Melbourne typically saves $350–$550/month on rent compared to Sydney at identical Australian federal tax rates.',
      'Singapore offers a 7–8 hour flight back to Australia with dramatically lower income tax (~8%–11% vs ~28%–33% in Australia).'
    ]
  },
  {
    slug: 'remote-worker-salary-geo-arbitrage-2026',
    category: 'remote-arbitrage',
    readingMinutes: 5,
    updatedAt: '2026-12-31',
    featuredPairs: [
      { from: 'san-francisco', to: 'lisbon' },
      { from: 'new-york', to: 'madrid' },
      { from: 'san-francisco', to: 'tokyo' },
      { from: 'san-francisco', to: 'dubai' }
    ],
    affiliateFromSlug: 'san-francisco',
    affiliateToSlug: 'lisbon',
    titles: {
      en: '2026 Remote Work Geo-Arbitrage Index: Keeping a $150k US Salary in Lisbon, Madrid, Tokyo or Dubai',
      ja: '2026年 リモートワーク地理的アービトラージ指数：年収15万USDでリスボン・マドリード・東京・ドバイに住むと？',
      de: 'Remote-Work Geo-Arbitrage-Index 2026: $150.000 US-Gehalt in Lissabon, Madrid, Tokio oder Dubai',
      fr: 'Indice Géo-Arbitrage Télétravail 2026 : vivre avec 150 000 $ à Lisbonne, Madrid, Tokyo ou Dubaï',
      es: 'Índice de Geo-Arbitraje Remoto 2026: vivir con $150.000 USD en Lisboa, Madrid, Tokio o Dubái',
      ko: '2026년 원격근무 지오아비트라지 지수: 연봉 15만 달러로 리스본·마드리드·도쿄·두바이 거주 시 저축액',
      zh: '2026 远程办公「地理套利」实测榜：拿着 15 万美元薪水住在里斯本、马德里、东京或迪拜能多攒多少钱？'
    },
    descriptions: {
      en: 'Exact 2026 tax and living-cost model showing how much of a $150,000 USD remote income you save in Dubai, Austin, Miami, Lisbon (IFICI), Madrid (Beckham), Tokyo, and San Francisco.',
      ja: 'リモート年収15万USDをドバイ・オースティン・マイアミ・リスボン・マドリード・東京・SFで受け取った場合の5年間総貯蓄額を精密算出。',
      de: 'Wie viel von $150.000 Remote-Gehalt nach Steuern und Miete in Dubai, Austin, Lissabon (IFICI), Madrid (Beckham), Tokio und SF übrig bleibt.',
      fr: 'Combien épargne un télétravailleur gagnant 150 000 $ à Dubaï, Austin, Lisbonne, Madrid, Tokyo ou San Francisco en 2026 ?',
      es: 'Cálculo exacto 2026 de cuánto ahorras con un salario remoto de $150.000 USD en Dubái, Austin, Lisboa, Madrid, Tokio y San Francisco.',
      ko: '연봉 15만 달러 원격근무자가 두바이·오스틴·리스본·마드리드·도쿄·샌프란시스코에 거주할 때 5년 누적 저축액을 비교합니다.',
      zh: '用 2026 确定性税制与生活成本模型实测：同样 15 万美元远程收入，在迪拜、奥斯汀、迈阿密、里斯本、马德里、东京与旧金山的 5 年总储蓄对比。'
    },
    executiveSummary: {
      en: 'Geo-arbitraging a location-independent $150,000 USD salary out of San Francisco into Dubai, Austin, Miami, Lisbon (IFICI 20%), or Madrid (Beckham Law 24%) turns ~$41,000/year in savings into $60,000–$105,000/year—cutting years off your path to financial independence.',
      ja: '年収15万USDのリモート収入をSFからドバイ・オースティン・リスボン（IFICI）・マドリード（ベッカム法）へ移すだけで、年間貯蓄額が約4.1万ドルから6万〜10.5万ドルへ跳ね上がります。',
      de: 'Wer $150.000 Remote-Einkommen von San Francisco nach Dubai, Austin, Lissabon (IFICI) oder Madrid (Beckham) verlagert, steigert die jährliche Ersparnis von ~$41k auf $60k–$105k.',
      fr: 'Délocaliser un revenu télétravail de 150 000 $ de San Francisco vers Dubaï, Austin, Lisbonne ou Madrid fait passer l’épargne annuelle de ~41k$ à 60k$–105k$.',
      es: 'Llevar un ingreso remoto de $150.000 USD desde San Francisco a Dubái, Austin, Lisboa o Madrid eleva el ahorro anual de ~$41k a $60k–$105k.',
      ko: '연봉 15만 달러 원격 소득을 샌프란시스코에서 두바이·오스틴·리스본·마드리드로 옮기면 연간 저축액이 약 4.1만 달러에서 6만~10.5만 달러로 급증합니다.',
      zh: '把 15 万美元不限地点的远程年薪从旧金山切到迪拜、奥斯汀、迈阿密、里斯本（IFICI 20%）或马德里（贝克汉姆法 24%），年净储蓄可从约 \$4.1 万跃升至 \$6 万–\$10.5 万。'
    },
    sections: [
      {
        heading: '$150,000 USD Remote Income: 7-Hub 5-Year Savings Comparison',
        paragraphs: [
          'True geo-arbitrage requires optimizing BOTH sides of the equation: legal tax residency (don’t accidentally trigger dual tax residency or a high progressive European bracket) and realistic modern apartment rents in expat-friendly neighborhoods.',
          'The table below computes exact 2026 taxes, living expenses, and 5-year cumulative savings for an identical $150,000 USD income across 7 global remote hubs.'
        ],
        table: buildRemoteGeoArbitrageTable()
      },
      {
        heading: 'Three Non-Negotiables for International Remote Workers',
        paragraphs: [
          '1. Legal Visa & Tax Residency: Tourist visas do not grant work rights or expat tax regimes—use official Digital Nomad Visas (Spain DNV, Portugal D8, UAE Virtual Work Visa) and register tax residency properly.',
          '2. Multi-Currency Cashflow: Receive USD and convert only monthly living expenses into EUR/JPY/AED via mid-market FX accounts (like Wise) rather than losing 3%–5% on debit card foreign transaction markups.',
          '3. Continuous Medical Coverage: Employer domestic plans rarely cover long-term stays abroad; carry international expat medical coverage (such as SafetyWing) from day one.'
        ]
      }
    ],
    keyTakeaways: [
      'A $150k remote worker saves more than 2× as much per month in Dubai or Austin—and ~50% more in Madrid/Lisbon under expat regimes—than in San Francisco.',
      'Even without tax loopholes, Tokyo’s low rent and affordable urban lifestyle yield strong USD savings for remote earners paid in USD.',
      'Use our $9.90 PDF Relocation Dossier to stress-test ±10% USD exchange rate swings before committing to a foreign lease.'
    ]
  }
]

export function getGuideBySlug(slug: string): RelocationGuide | undefined {
  return RELOCATION_GUIDES.find(g => g.slug === slug)
}

export function getLocalizedPairLabel(fromSlug: string, toSlug: string, locale: SupportedLocale): string {
  const from = getCityBySlug(fromSlug)
  const to = getCityBySlug(toSlug)
  if (!from || !to) return `${fromSlug} vs ${toSlug}`
  return `${getCityName(from, locale)} vs ${getCityName(to, locale)}`
}
