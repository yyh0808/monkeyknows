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

export const COMPANY_DATASET_META = {
  updatedAt: companyDataRaw.updatedAt,
  fiscalYears: companyDataRaw.fiscalYears,
  source: companyDataRaw.source,
  warehouseTotalEmployers: companyDataRaw.warehouseTotalEmployers,
  featuredCount: companyDataRaw.featuredCount
}

export const COMPANIES: CompanyH1bProfile[] = companyDataRaw.companies as CompanyH1bProfile[]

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
  return COMPANIES.find(c => c.slug === slug)
}

export function getCompanyBandSalary(company: CompanyH1bProfile, band: SalaryBandKey): number {
  if (band === 'p25') return company.p25Usd
  if (band === 'p75') return company.p75Usd
  return company.medianUsd
}

export function simulateCompanyAcrossUsHubs(
  company: CompanyH1bProfile,
  band: SalaryBandKey = 'median'
): CompanyUsHubSimulation[] {
  const grossUsd = getCompanyBandSalary(company, band)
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
