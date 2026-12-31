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
  category: 'rankings' | 'us-tax' | 'europe-expat' | 'uk-tax' | 'apac-relocation'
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
