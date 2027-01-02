import occupationsRaw from '../data/us-occupations.json'
import { calculateUsTax } from '../tax/us'

export interface UsStateTaxMeta {
  code: string
  name: string
  jurisdictionId?: 'us-ca' | 'us-ny-nyc' | 'us-wa' | 'us-tx' | 'us-fl' | 'us-ma' | 'us-il'
  /** Approximate 2026 effective state income tax rate on $100k–$180k W-2 income when not modeled by bracket engine */
  approxStateRate: number
  /** US BEA Regional Price Parity index (100 = US National Average) */
  beaRpp: number
  isZeroTax: boolean
  hubCitySlug: string
}

export const US_STATE_META: Record<string, UsStateTaxMeta> = {
  CA: { code: 'CA', name: 'California', jurisdictionId: 'us-ca', approxStateRate: 0.088, beaRpp: 112.5, isZeroTax: false, hubCitySlug: 'san-francisco' },
  NY: { code: 'NY', name: 'New York', jurisdictionId: 'us-ny-nyc', approxStateRate: 0.095, beaRpp: 108.4, isZeroTax: false, hubCitySlug: 'new-york' },
  WA: { code: 'WA', name: 'Washington', jurisdictionId: 'us-wa', approxStateRate: 0.0, beaRpp: 108.6, isZeroTax: true, hubCitySlug: 'seattle' },
  TX: { code: 'TX', name: 'Texas', jurisdictionId: 'us-tx', approxStateRate: 0.0, beaRpp: 97.5, isZeroTax: true, hubCitySlug: 'austin' },
  FL: { code: 'FL', name: 'Florida', jurisdictionId: 'us-fl', approxStateRate: 0.0, beaRpp: 103.5, isZeroTax: true, hubCitySlug: 'miami' },
  MA: { code: 'MA', name: 'Massachusetts', jurisdictionId: 'us-ma', approxStateRate: 0.05, beaRpp: 108.2, isZeroTax: false, hubCitySlug: 'boston' },
  IL: { code: 'IL', name: 'Illinois', jurisdictionId: 'us-il', approxStateRate: 0.0495, beaRpp: 98.9, isZeroTax: false, hubCitySlug: 'chicago' },
  NJ: { code: 'NJ', name: 'New Jersey', approxStateRate: 0.058, beaRpp: 108.9, isZeroTax: false, hubCitySlug: 'new-york' },
  VA: { code: 'VA', name: 'Virginia', approxStateRate: 0.053, beaRpp: 101.5, isZeroTax: false, hubCitySlug: 'new-york' },
  GA: { code: 'GA', name: 'Georgia', approxStateRate: 0.0519, beaRpp: 96.7, isZeroTax: false, hubCitySlug: 'austin' },
  NC: { code: 'NC', name: 'North Carolina', approxStateRate: 0.0425, beaRpp: 94.8, isZeroTax: false, hubCitySlug: 'austin' },
  PA: { code: 'PA', name: 'Pennsylvania', approxStateRate: 0.0307, beaRpp: 97.5, isZeroTax: false, hubCitySlug: 'new-york' },
  OH: { code: 'OH', name: 'Ohio', approxStateRate: 0.031, beaRpp: 91.6, isZeroTax: false, hubCitySlug: 'chicago' },
  MI: { code: 'MI', name: 'Michigan', approxStateRate: 0.0425, beaRpp: 92.4, isZeroTax: false, hubCitySlug: 'chicago' },
  CO: { code: 'CO', name: 'Colorado', approxStateRate: 0.044, beaRpp: 101.4, isZeroTax: false, hubCitySlug: 'austin' },
  AZ: { code: 'AZ', name: 'Arizona', approxStateRate: 0.025, beaRpp: 101.1, isZeroTax: false, hubCitySlug: 'los-angeles' },
  MN: { code: 'MN', name: 'Minnesota', approxStateRate: 0.068, beaRpp: 97.7, isZeroTax: false, hubCitySlug: 'chicago' },
  MD: { code: 'MD', name: 'Maryland', approxStateRate: 0.075, beaRpp: 105.0, isZeroTax: false, hubCitySlug: 'new-york' },
  CT: { code: 'CT', name: 'Connecticut', approxStateRate: 0.055, beaRpp: 104.0, isZeroTax: false, hubCitySlug: 'new-york' },
  OR: { code: 'OR', name: 'Oregon', approxStateRate: 0.084, beaRpp: 104.5, isZeroTax: false, hubCitySlug: 'seattle' },
  UT: { code: 'UT', name: 'Utah', approxStateRate: 0.0455, beaRpp: 97.4, isZeroTax: false, hubCitySlug: 'austin' },
  WI: { code: 'WI', name: 'Wisconsin', approxStateRate: 0.051, beaRpp: 93.1, isZeroTax: false, hubCitySlug: 'chicago' },
  MO: { code: 'MO', name: 'Missouri', approxStateRate: 0.046, beaRpp: 91.5, isZeroTax: false, hubCitySlug: 'chicago' },
  IN: { code: 'IN', name: 'Indiana', approxStateRate: 0.03, beaRpp: 92.2, isZeroTax: false, hubCitySlug: 'chicago' },
  TN: { code: 'TN', name: 'Tennessee', approxStateRate: 0.0, beaRpp: 93.0, isZeroTax: true, hubCitySlug: 'austin' },
  NV: { code: 'NV', name: 'Nevada', approxStateRate: 0.0, beaRpp: 98.4, isZeroTax: true, hubCitySlug: 'los-angeles' },
  NH: { code: 'NH', name: 'New Hampshire', approxStateRate: 0.0, beaRpp: 106.1, isZeroTax: true, hubCitySlug: 'boston' },
  DE: { code: 'DE', name: 'Delaware', approxStateRate: 0.055, beaRpp: 98.5, isZeroTax: false, hubCitySlug: 'new-york' },
  DC: { code: 'DC', name: 'District of Columbia', approxStateRate: 0.078, beaRpp: 110.8, isZeroTax: false, hubCitySlug: 'new-york' },
  IA: { code: 'IA', name: 'Iowa', approxStateRate: 0.038, beaRpp: 89.9, isZeroTax: false, hubCitySlug: 'chicago' },
  KY: { code: 'KY', name: 'Kentucky', approxStateRate: 0.04, beaRpp: 90.2, isZeroTax: false, hubCitySlug: 'chicago' },
  KS: { code: 'KS', name: 'Kansas', approxStateRate: 0.051, beaRpp: 90.6, isZeroTax: false, hubCitySlug: 'austin' },
  NE: { code: 'NE', name: 'Nebraska', approxStateRate: 0.051, beaRpp: 91.5, isZeroTax: false, hubCitySlug: 'chicago' },
  SC: { code: 'SC', name: 'South Carolina', approxStateRate: 0.055, beaRpp: 94.3, isZeroTax: false, hubCitySlug: 'miami' },
  AL: { code: 'AL', name: 'Alabama', approxStateRate: 0.044, beaRpp: 89.9, isZeroTax: false, hubCitySlug: 'austin' },
  LA: { code: 'LA', name: 'Louisiana', approxStateRate: 0.03, beaRpp: 90.8, isZeroTax: false, hubCitySlug: 'austin' },
  OK: { code: 'OK', name: 'Oklahoma', approxStateRate: 0.045, beaRpp: 89.5, isZeroTax: false, hubCitySlug: 'austin' },
  AR: { code: 'AR', name: 'Arkansas', approxStateRate: 0.039, beaRpp: 87.5, isZeroTax: false, hubCitySlug: 'austin' },
  ID: { code: 'ID', name: 'Idaho', approxStateRate: 0.0569, beaRpp: 94.2, isZeroTax: false, hubCitySlug: 'seattle' },
  NM: { code: 'NM', name: 'New Mexico', approxStateRate: 0.047, beaRpp: 91.8, isZeroTax: false, hubCitySlug: 'austin' },
  RI: { code: 'RI', name: 'Rhode Island', approxStateRate: 0.048, beaRpp: 103.5, isZeroTax: false, hubCitySlug: 'boston' },
  ME: { code: 'ME', name: 'Maine', approxStateRate: 0.062, beaRpp: 100.2, isZeroTax: false, hubCitySlug: 'boston' },
  VT: { code: 'VT', name: 'Vermont', approxStateRate: 0.061, beaRpp: 100.8, isZeroTax: false, hubCitySlug: 'boston' },
  HI: { code: 'HI', name: 'Hawaii', approxStateRate: 0.082, beaRpp: 108.6, isZeroTax: false, hubCitySlug: 'los-angeles' },
  AK: { code: 'AK', name: 'Alaska', approxStateRate: 0.0, beaRpp: 102.0, isZeroTax: true, hubCitySlug: 'seattle' },
  WY: { code: 'WY', name: 'Wyoming', approxStateRate: 0.0, beaRpp: 91.9, isZeroTax: true, hubCitySlug: 'austin' },
  SD: { code: 'SD', name: 'South Dakota', approxStateRate: 0.0, beaRpp: 89.5, isZeroTax: true, hubCitySlug: 'chicago' },
  ND: { code: 'ND', name: 'North Dakota', approxStateRate: 0.0195, beaRpp: 89.2, isZeroTax: false, hubCitySlug: 'chicago' },
  MT: { code: 'MT', name: 'Montana', approxStateRate: 0.054, beaRpp: 93.8, isZeroTax: false, hubCitySlug: 'seattle' },
  WV: { code: 'WV', name: 'West Virginia', approxStateRate: 0.046, beaRpp: 89.8, isZeroTax: false, hubCitySlug: 'chicago' },
  MS: { code: 'MS', name: 'Mississippi', approxStateRate: 0.044, beaRpp: 87.3, isZeroTax: false, hubCitySlug: 'austin' }
}

export interface UsOccupationStateRow {
  stateCode: string
  stateName: string
  filings: number
  medianGrossUsd: number
  stateTaxUsd: number
  effectiveTaxRate: number
  netAnnualUsd: number
  netMonthlyUsd: number
  beaRpp: number
  realPurchasingPowerUsd: number
  isZeroTax: boolean
  hubCitySlug: string
}

export interface UsOccupationTrendRow {
  fiscalYear: number
  filings: number
  p25Usd: number
  medianUsd: number
  p75Usd: number
}

export interface UsOccupationProfile {
  slug: string
  socCode: string
  title: string
  totalFilings: number
  stateCount: number
  nationalP25Usd: number
  nationalMedianUsd: number
  nationalP75Usd: number
  latestYear: number
  states: Array<[string, number, number]>
  trend: Array<[number, number, number, number, number]>
}

export const US_OCCUPATIONS_META = {
  updatedAt: occupationsRaw.updatedAt,
  source: occupationsRaw.source,
  count: occupationsRaw.count
}

export const US_OCCUPATIONS: UsOccupationProfile[] = occupationsRaw.occupations as UsOccupationProfile[]

const OCC_BY_SLUG = new Map<string, UsOccupationProfile>(US_OCCUPATIONS.map(o => [o.slug, o]))

export function getUsOccupationBySlug(slug: string): UsOccupationProfile | undefined {
  return OCC_BY_SLUG.get(slug.toLowerCase())
}

export function getOccupationTrend(occ: UsOccupationProfile): UsOccupationTrendRow[] {
  return occ.trend.map(([fiscalYear, filings, p25Usd, medianUsd, p75Usd]) => ({
    fiscalYear,
    filings,
    p25Usd,
    medianUsd,
    p75Usd
  }))
}

export function rankStatesForOccupation(
  occ: UsOccupationProfile,
  sortBy: 'realPurchasingPower' | 'netAnnual' | 'medianGross' = 'realPurchasingPower'
): UsOccupationStateRow[] {
  const rows: UsOccupationStateRow[] = []
  for (const [stateCode, filings, medianGrossUsd] of occ.states) {
    const meta = US_STATE_META[stateCode]
    if (!meta) continue
    let netAnnualUsd: number
    let stateTaxUsd: number
    let effectiveTaxRate: number

    if (meta.jurisdictionId) {
      const tax = calculateUsTax({
        jurisdictionId: meta.jurisdictionId,
        grossAnnualLocal: medianGrossUsd,
        filingStatus: 'single'
      })
      netAnnualUsd = Math.round(tax.netAnnual)
      stateTaxUsd = Math.round(tax.localOrStateTax)
      effectiveTaxRate = tax.effectiveTaxRate
    } else {
      const fedOnly = calculateUsTax({
        jurisdictionId: 'us-tx',
        grossAnnualLocal: medianGrossUsd,
        filingStatus: 'single'
      })
      stateTaxUsd = Math.round(medianGrossUsd * meta.approxStateRate)
      netAnnualUsd = Math.round(fedOnly.netAnnual - stateTaxUsd)
      effectiveTaxRate = (fedOnly.totalTax + stateTaxUsd) / Math.max(1, medianGrossUsd)
    }

    const realPurchasingPowerUsd = Math.round(netAnnualUsd / (meta.beaRpp / 100))
    rows.push({
      stateCode,
      stateName: meta.name,
      filings,
      medianGrossUsd,
      stateTaxUsd,
      effectiveTaxRate,
      netAnnualUsd,
      netMonthlyUsd: Math.round(netAnnualUsd / 12),
      beaRpp: meta.beaRpp,
      realPurchasingPowerUsd,
      isZeroTax: meta.isZeroTax,
      hubCitySlug: meta.hubCitySlug
    })
  }

  return rows.sort((a, b) => {
    if (sortBy === 'netAnnual') return b.netAnnualUsd - a.netAnnualUsd
    if (sortBy === 'medianGross') return b.medianGrossUsd - a.medianGrossUsd
    return b.realPurchasingPowerUsd - a.realPurchasingPowerUsd
  })
}
