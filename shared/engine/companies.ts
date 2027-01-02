import companyDataRaw from '../data/company-salaries.json'
import { CITIES, DEFAULT_LIFESTYLE, buildCitySnapshot, getCityBySlug } from './compare'
import type { CityProfile } from '../types/city'

export type SalaryBandKey = 'p25' | 'median' | 'p75'

export interface CompanyH1bProfile {
  slug: string
  name: string
  legalName: string
  hqState: string
  topState: string
  primaryCitySlug: string
  lcaTotal: number
  lcaFy2024: number
  lcaFy2025: number
  lcaFy2026: number
  permTotal: number
  distinctTitles: number
  topRole: string
  topRoleFilings: number
  p25Usd: number
  medianUsd: number
  p75Usd: number
  sponsorScore: number
}

export interface CompanyUsHubSimulation {
  city: CityProfile
  grossUsd: number
  effectiveTaxRate: number
  stateTaxUsd: number
  netAnnualUsd: number
  netMonthlyUsd: number
  livingMonthlyUsd: number
  monthlySavingsUsd: number
  fiveYearSavingsUsd: number
  deltaVsHq5yUsd: number
  isPrimaryHub: boolean
}

type CompactCompanyTuple = [
  string, string, string, string, string, string,
  number, number, number, number, number, number,
  string, number, number, number, number, number?
]

function hydrateCompany(raw: CompactCompanyTuple | CompanyH1bProfile): CompanyH1bProfile {
  if (!Array.isArray(raw)) return raw
  return {
    slug: raw[0],
    name: raw[1],
    legalName: raw[2],
    hqState: raw[3],
    topState: raw[4],
    primaryCitySlug: raw[5],
    lcaTotal: raw[6],
    lcaFy2024: raw[7],
    lcaFy2025: raw[8],
    lcaFy2026: raw[9],
    permTotal: raw[10],
    distinctTitles: raw[11],
    topRole: raw[12],
    topRoleFilings: raw[13],
    p25Usd: raw[14],
    medianUsd: raw[15],
    p75Usd: raw[16],
    sponsorScore: typeof raw[17] === 'number' ? raw[17] : 65
  }
}

export const COMPANY_DATASET_META = {
  updatedAt: companyDataRaw.updatedAt,
  fiscalYears: companyDataRaw.fiscalYears,
  source: companyDataRaw.source,
  warehouseTotalEmployers: companyDataRaw.warehouseTotalEmployers,
  featuredCount: companyDataRaw.featuredCount
}

export const COMPANIES: CompanyH1bProfile[] = (companyDataRaw.companies as Array<CompactCompanyTuple | CompanyH1bProfile>).map(hydrateCompany)

const COMPANY_BY_SLUG = new Map<string, CompanyH1bProfile>(COMPANIES.map(c => [c.slug, c]))

export const US_HUB_SLUGS = [
  'san-francisco',
  'new-york',
  'seattle',
  'austin',
  'miami',
  'boston',
  'chicago',
  'los-angeles'
] as const

export function getCompanyBySlug(slug: string): CompanyH1bProfile | undefined {
  return COMPANY_BY_SLUG.get(slug.toLowerCase())
}

export function getCompanyBandSalary(company: CompanyH1bProfile, band: SalaryBandKey): number {
  if (band === 'p25') return company.p25Usd
  if (band === 'p75') return company.p75Usd
  return company.medianUsd
}

export function simulateCompanyAcrossUsHubs(
  company: CompanyH1bProfile,
  bandOrCustomGross: SalaryBandKey | number = 'median'
): CompanyUsHubSimulation[] {
  const grossUsd = typeof bandOrCustomGross === 'number'
    ? Math.max(0, bandOrCustomGross)
    : getCompanyBandSalary(company, bandOrCustomGross)
  const primaryCity = getCityBySlug(company.primaryCitySlug) || CITIES[0]!
  const primarySnap = buildCitySnapshot(primaryCity, grossUsd, DEFAULT_LIFESTYLE, { filingStatus: 'single' })

  return US_HUB_SLUGS.map(slug => {
    const city = getCityBySlug(slug)!
    const snap = buildCitySnapshot(city, grossUsd, DEFAULT_LIFESTYLE, { filingStatus: 'single' })
    return {
      city,
      grossUsd,
      effectiveTaxRate: snap.tax.effectiveTaxRate,
      stateTaxUsd: snap.tax.localOrStateTax,
      netAnnualUsd: snap.tax.netAnnual,
      netMonthlyUsd: snap.tax.netMonthly,
      livingMonthlyUsd: snap.expenses.totalMonthlyUsd,
      monthlySavingsUsd: snap.monthlySavingsUsd,
      fiveYearSavingsUsd: snap.fiveYearSavingsUsd,
      deltaVsHq5yUsd: Math.round(snap.fiveYearSavingsUsd - primarySnap.fiveYearSavingsUsd),
      isPrimaryHub: city.slug === primaryCity.slug
    }
  }).sort((a, b) => b.monthlySavingsUsd - a.monthlySavingsUsd)
}

export interface UsSponsorFilter {
  q?: string
  state?: string
  minSalary?: number
  permOnly?: boolean
  minScore?: number
}

export function filterUsSponsors(filter: UsSponsorFilter = {}): CompanyH1bProfile[] {
  const q = (filter.q || '').trim().toLowerCase()
  const state = (filter.state || '').trim().toUpperCase()
  const minSalary = Number(filter.minSalary) || 0
  const minScore = Number(filter.minScore) || 0
  const permOnly = Boolean(filter.permOnly)

  return COMPANIES.filter(c => {
    if (state && state !== 'ALL' && c.topState !== state && c.hqState !== state) return false
    if (minSalary > 0 && c.medianUsd < minSalary) return false
    if (minScore > 0 && c.sponsorScore < minScore) return false
    if (permOnly && c.permTotal <= 0) return false
    if (q) {
      const hay = `${c.name} ${c.topRole} ${c.hqState} ${c.topState}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}

function csvCell(val: string | number): string {
  const s = String(val ?? '')
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function serializeUsSponsorsCsv(rows: CompanyH1bProfile[], siteUrl = 'https://citynetpay.com'): string {
  const base = siteUrl.replace(/\/$/, '')
  const header = [
    'Employer Name',
    'Sponsor Score (0-100)',
    'HQ State',
    'Top Worksite State',
    'H-1B LCA Filings (FY24-26)',
    'FY2026 Filings',
    'Green Card PERM Certified',
    'Top Sponsored Role',
    'DOL P25 Base (USD)',
    'DOL Median Base (USD)',
    'DOL P75 Base (USD)',
    'CityNetPay Profile URL'
  ].join(',')

  const lines = rows.map(c => [
    csvCell(c.name),
    c.sponsorScore,
    csvCell(c.hqState),
    csvCell(c.topState),
    c.lcaTotal,
    c.lcaFy2026,
    c.permTotal,
    csvCell(c.topRole),
    c.p25Usd,
    c.medianUsd,
    c.p75Usd,
    csvCell(`${base}/company/${c.slug}/`)
  ].join(','))

  return `\uFEFF${header}\n${lines.join('\n')}\n`
}
