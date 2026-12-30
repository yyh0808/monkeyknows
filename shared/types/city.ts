import type { TaxJurisdictionId } from './tax'

export type WorldRegion = 'north-america' | 'europe' | 'middle-east' | 'apac'

export interface MonthlyCostsLocal {
  rent1brCenter: number
  rent1brSuburb: number
  rent3brFamily: number
  groceriesSingle: number
  diningAndLifestyle: number
  transitPass: number
  utilitiesAndInternet: number
  childcareOrSchooling: number
  healthInsuranceExtra: number
}

export interface CityProfile {
  slug: string
  nameEn: string
  nameZh: string
  countryCode: string
  countryNameEn: string
  countryNameZh: string
  jurisdictionId: TaxJurisdictionId
  currency: string
  currencySymbol: string
  region: WorldRegion
  monthlyCostsLocal: MonthlyCostsLocal
  /** Composite cost-of-living index relative to New York City = 100 (incl. housing weight) */
  colIndexVsNyc: number
  /** Reference gross annual salary in local currency for default landing page simulation */
  defaultReferenceSalaryLocal: number
  /** Notable tax or living quirk shown on city & comparison pages */
  highlightsEn: string[]
  highlightsZh: string[]
  dataSourceTag: string
  lastVerified: string
}

export interface FxRatesData {
  base: 'USD'
  updatedAt: string
  source: string
  /** Units of currency per 1 USD (e.g., JPY: 154.0, GBP: 0.79) */
  rates: Record<string, number>
}

export interface CityPairEntry {
  from: string
  to: string
  corridor: 'us-domestic' | 'na-apac' | 'europe-global' | 'apac-intra'
  priority: 'P0' | 'P1'
}
