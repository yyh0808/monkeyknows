import { COMPANIES, getCompanyBySlug, US_HUB_SLUGS, type CompanyH1bProfile } from './companies'
import { buildCitySnapshot, DEFAULT_LIFESTYLE, getCityBySlug } from './compare'
import type { CityProfile } from '../types/city'

export interface MarqueeCompanyPair {
  a: string
  b: string
  category: 'ai-labs' | 'big-tech' | 'fintech-saas' | 'quant-finance'
}

export const MARQUEE_COMPANY_PAIRS: MarqueeCompanyPair[] = [
  // AI Labs & Infra
  { a: 'openai-opco', b: 'anthropic', category: 'ai-labs' },
  { a: 'openai-opco', b: 'google', category: 'ai-labs' },
  { a: 'anthropic', b: 'google', category: 'ai-labs' },
  { a: 'openai-opco', b: 'meta-platforms', category: 'ai-labs' },
  { a: 'anthropic', b: 'meta-platforms', category: 'ai-labs' },
  { a: 'openai-opco', b: 'nvidia', category: 'ai-labs' },
  { a: 'anthropic', b: 'nvidia', category: 'ai-labs' },
  { a: 'openai-opco', b: 'databricks', category: 'ai-labs' },
  { a: 'databricks', b: 'snowflake', category: 'ai-labs' },
  { a: 'nvidia', b: 'databricks', category: 'ai-labs' },
  // Big Tech Head-to-Head
  { a: 'google', b: 'meta-platforms', category: 'big-tech' },
  { a: 'google', b: 'apple', category: 'big-tech' },
  { a: 'google', b: 'microsoft', category: 'big-tech' },
  { a: 'google', b: 'amazon-com-services', category: 'big-tech' },
  { a: 'google', b: 'nvidia', category: 'big-tech' },
  { a: 'meta-platforms', b: 'apple', category: 'big-tech' },
  { a: 'meta-platforms', b: 'nvidia', category: 'big-tech' },
  { a: 'meta-platforms', b: 'amazon-com-services', category: 'big-tech' },
  { a: 'meta-platforms', b: 'netflix', category: 'big-tech' },
  { a: 'apple', b: 'nvidia', category: 'big-tech' },
  { a: 'apple', b: 'microsoft', category: 'big-tech' },
  { a: 'microsoft', b: 'amazon-com-services', category: 'big-tech' },
  { a: 'amazon-com-services', b: 'nvidia', category: 'big-tech' },
  { a: 'amazon-com-services', b: 'netflix', category: 'big-tech' },
  { a: 'netflix', b: 'google', category: 'big-tech' },
  { a: 'netflix', b: 'apple', category: 'big-tech' },
  { a: 'salesforce', b: 'google', category: 'big-tech' },
  { a: 'tesla', b: 'nvidia', category: 'big-tech' },
  { a: 'tiktok', b: 'meta-platforms', category: 'big-tech' },
  { a: 'uber-technologies', b: 'doordash', category: 'big-tech' },
  // Fintech / SaaS / High-Growth
  { a: 'stripe', b: 'coinbase', category: 'fintech-saas' },
  { a: 'stripe', b: 'block', category: 'fintech-saas' },
  { a: 'stripe', b: 'google', category: 'fintech-saas' },
  { a: 'stripe', b: 'databricks', category: 'fintech-saas' },
  { a: 'figma', b: 'stripe', category: 'fintech-saas' },
  { a: 'figma', b: 'airbnb', category: 'fintech-saas' },
  { a: 'palantir-technologies', b: 'google', category: 'fintech-saas' },
  { a: 'palantir-technologies', b: 'openai-opco', category: 'fintech-saas' },
  // Quant & Wall Street
  { a: 'jpmorgan-chase', b: 'goldman-sachs-and', category: 'quant-finance' },
  { a: 'citadel-securities-americas-services', b: 'openai-opco', category: 'quant-finance' }
]

export interface CompanyOfferSideInput {
  companyQuery: string
  citySlug?: string
  baseUsd?: number
  equityBonusUsd?: number
}

export interface CompanyOfferSideResult {
  company: CompanyH1bProfile
  city: CityProfile
  baseUsd: number
  equityBonusUsd: number
  totalCompUsd: number
  effectiveTaxRate: number
  federalAndFicaUsd: number
  stateTaxUsd: number
  netAnnualUsd: number
  netMonthlyUsd: number
  livingMonthlyUsd: number
  monthlySavingsUsd: number
  fiveYearSavingsUsd: number
  dolBandLabel: string
  deltaVsDolMedianUsd: number
  fiveYearGapToP75Usd: number
}

export interface CompanyComparisonResult {
  sideA: CompanyOfferSideResult
  sideB: CompanyOfferSideResult
  winner: 'a' | 'b' | 'tie'
  winnerName: string
  monthlySavingsDiffUsd: number
  fiveYearSavingsDiffUsd: number
  stateTaxDeltaAnnualUsd: number
  verdictEn: string
  visualUrl: string
  dossierUrl: string
}

export function resolveCompanyByQuery(query: string): CompanyH1bProfile | undefined {
  const q = query.trim().toLowerCase()
  if (!q) return undefined
  return getCompanyBySlug(q) || COMPANIES.find(c => c.slug.includes(q) || c.name.toLowerCase().includes(q))
}

export function parseCompanyPairSlug(pairParam: string): { companyA: CompanyH1bProfile; companyB: CompanyH1bProfile } | null {
  const raw = pairParam.trim().toLowerCase()
  const idx = raw.indexOf('-vs-')
  if (idx <= 0) return null
  const slugA = raw.slice(0, idx)
  const slugB = raw.slice(idx + 4)
  if (!slugA || !slugB) return null
  const companyA = getCompanyBySlug(slugA)
  const companyB = getCompanyBySlug(slugB)
  if (!companyA || !companyB) return null
  return { companyA, companyB }
}

function buildOfferSide(input: CompanyOfferSideInput): CompanyOfferSideResult {
  const company = resolveCompanyByQuery(input.companyQuery)
  if (!company) {
    throw new Error(`Unknown employer "${input.companyQuery}". Try openai-opco, anthropic, google, nvidia, meta-platforms, stripe, databricks.`)
  }
  const requestedCity = input.citySlug && (US_HUB_SLUGS as readonly string[]).includes(input.citySlug)
    ? getCityBySlug(input.citySlug)
    : undefined
  const city = requestedCity || getCityBySlug(company.primaryCitySlug) || getCityBySlug('san-francisco')!

  const baseUsd = typeof input.baseUsd === 'number' && Number.isFinite(input.baseUsd) && input.baseUsd > 0
    ? Math.round(input.baseUsd)
    : company.medianUsd
  const equityBonusUsd = typeof input.equityBonusUsd === 'number' && Number.isFinite(input.equityBonusUsd) && input.equityBonusUsd >= 0
    ? Math.round(input.equityBonusUsd)
    : 0
  const totalCompUsd = baseUsd + equityBonusUsd

  const snap = buildCitySnapshot(city, totalCompUsd, DEFAULT_LIFESTYLE, { filingStatus: 'single' })
  const dolBandLabel = baseUsd >= company.p75Usd
    ? 'Strong (≥ Official DOL P75)'
    : baseUsd >= company.medianUsd
      ? 'Competitive (DOL Median–P75)'
      : baseUsd >= company.p25Usd
        ? 'Below Median (Counter-Offer Leverage)'
        : 'Underpaid Alert (< Official DOL P25)'

  return {
    company,
    city,
    baseUsd,
    equityBonusUsd,
    totalCompUsd,
    effectiveTaxRate: snap.tax.effectiveTaxRate,
    federalAndFicaUsd: Math.round(snap.tax.incomeTax + snap.tax.socialSecurity),
    stateTaxUsd: Math.round(snap.tax.localOrStateTax),
    netAnnualUsd: Math.round(snap.tax.netAnnual),
    netMonthlyUsd: Math.round(snap.tax.netMonthly),
    livingMonthlyUsd: Math.round(snap.expenses.totalMonthlyUsd),
    monthlySavingsUsd: Math.round(snap.monthlySavingsUsd),
    fiveYearSavingsUsd: Math.round(snap.fiveYearSavingsUsd),
    dolBandLabel,
    deltaVsDolMedianUsd: baseUsd - company.medianUsd,
    fiveYearGapToP75Usd: Math.max(0, company.p75Usd - baseUsd) * 5
  }
}

export function compareCompanyOffers(
  a: CompanyOfferSideInput,
  b: CompanyOfferSideInput,
  siteUrl = 'https://citynetpay.com'
): CompanyComparisonResult {
  const sideA = buildOfferSide(a)
  const sideB = buildOfferSide(b)
  const base = siteUrl.replace(/\/$/, '')

  const diffMonthly = sideB.monthlySavingsUsd - sideA.monthlySavingsUsd
  const diffFiveYear = sideB.fiveYearSavingsUsd - sideA.fiveYearSavingsUsd
  const absMonthly = Math.abs(diffMonthly)
  const absFiveYear = Math.abs(diffFiveYear)

  const winner: 'a' | 'b' | 'tie' = Math.abs(diffMonthly) < 25 ? 'tie' : diffMonthly > 0 ? 'b' : 'a'
  const winnerSide = winner === 'b' ? sideB : sideA
  const loserSide = winner === 'b' ? sideA : sideB

  const verdictEn = winner === 'tie'
    ? `${sideA.company.name} (${sideA.city.nameEn}) and ${sideB.company.name} (${sideB.city.nameEn}) produce nearly identical 2026 after-tax net savings (~$${sideA.monthlySavingsUsd.toLocaleString('en-US')}/mo).`
    : `${winnerSide.company.name} in ${winnerSide.city.nameEn} wins by +$${absMonthly.toLocaleString('en-US')}/mo (+$${absFiveYear.toLocaleString('en-US')} over 5 years) in real after-tax net savings vs ${loserSide.company.name} in ${loserSide.city.nameEn}.`

  const visualUrl = `${base}/company-vs/${sideA.company.slug}-vs-${sideB.company.slug}/`
  const dossierUrl = `${base}/dossier/?from=${encodeURIComponent(sideA.city.slug)}&fromSalary=${sideA.totalCompUsd}&to=${encodeURIComponent(sideB.city.slug)}&toSalary=${sideB.totalCompUsd}`

  return {
    sideA,
    sideB,
    winner,
    winnerName: winner === 'tie' ? 'Tie' : winnerSide.company.name,
    monthlySavingsDiffUsd: diffMonthly,
    fiveYearSavingsDiffUsd: diffFiveYear,
    stateTaxDeltaAnnualUsd: sideB.stateTaxUsd - sideA.stateTaxUsd,
    verdictEn,
    visualUrl,
    dossierUrl
  }
}
