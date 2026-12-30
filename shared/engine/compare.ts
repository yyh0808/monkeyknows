import citiesRaw from '../data/cities.json'
import fxRaw from '../data/fx-rates.json'
import pairsRaw from '../data/city-pairs.json'
import type { CityPairEntry, CityProfile, FxRatesData } from '../types/city'
import type {
  CityFinancialSnapshot,
  ComparisonInput,
  ComparisonResult,
  EquivalentSalaryResult,
  LifestyleProfile,
  MonthlyExpenseBreakdown
} from '../types/compare'
import { calculateTax } from '../tax/registry'
import { round2 } from '../tax/brackets'
import { buildVerdictSummary } from './verdict'

export const CITIES: CityProfile[] = citiesRaw as CityProfile[]
export const FX_RATES: FxRatesData = fxRaw as FxRatesData
export const CITY_PAIRS: CityPairEntry[] = pairsRaw as CityPairEntry[]

const CITY_MAP = new Map<string, CityProfile>(CITIES.map(c => [c.slug, c]))

export const DEFAULT_LIFESTYLE: LifestyleProfile = {
  household: 'single',
  housing: '1br-center',
  customRentFromLocal: null,
  customRentToLocal: null,
  includeChildcare: false
}

export const TAX_DISCLAIMER =
  'Estimates are calculated from published standard 2025/2026 national/regional tax schedules and official cost-of-living benchmarks (World Bank ICP, OECD, Eurostat, US BEA) for relocation decision comparison only. Not formal tax, legal, or financial advice.'

export function getAllCities(): CityProfile[] {
  return CITIES
}

export function getCityBySlug(slug: string): CityProfile | undefined {
  return CITY_MAP.get(slug.toLowerCase().trim())
}

export function getFxRateToUsd(currency: string): number {
  const ratePerUsd = FX_RATES.rates[currency.toUpperCase()]
  if (!ratePerUsd || ratePerUsd <= 0) {
    throw new Error(`Unsupported currency: ${currency}`)
  }
  return ratePerUsd
}

export function convertCurrency(amount: number, fromCurrency: string, toCurrency: string): number {
  if (!Number.isFinite(amount)) return 0
  if (fromCurrency === toCurrency) return round2(amount)
  const fromPerUsd = getFxRateToUsd(fromCurrency)
  const toPerUsd = getFxRateToUsd(toCurrency)
  const usd = amount / fromPerUsd
  return round2(usd * toPerUsd)
}

export function formatMoney(amount: number, currency: string, compact = false): string {
  const abs = Math.abs(amount)
  const sign = amount < 0 ? '-' : ''
  const zeroDecimal = currency === 'JPY' || currency === 'KRW'
  const symbols: Record<string, string> = {
    USD: '$',
    CAD: 'CA$',
    GBP: '£',
    EUR: '€',
    CHF: 'CHF ',
    AED: 'AED ',
    SGD: 'S$',
    JPY: '¥',
    KRW: '₩',
    AUD: 'A$',
    CNY: '¥',
    HKD: 'HK$'
  }
  const sym = symbols[currency] ?? `${currency} `

  if (compact && abs >= 1_000_000) {
    return `${sign}${sym}${(abs / 1_000_000).toFixed(2)}M`
  }
  if (compact && abs >= 10_000) {
    return `${sign}${sym}${(abs / 1_000).toFixed(1)}k`
  }

  return `${sign}${sym}${Math.round(abs).toLocaleString('en-US', {
    maximumFractionDigits: zeroDecimal ? 0 : 0
  })}`
}

export function computeMonthlyExpenses(
  city: CityProfile,
  lifestyle: LifestyleProfile,
  customRentOverride?: number | null
): MonthlyExpenseBreakdown {
  const c = city.monthlyCostsLocal
  const householdFactor =
    lifestyle.household === 'family' ? 2.15 : lifestyle.household === 'couple' ? 1.65 : 1.0
  const transitFactor =
    lifestyle.household === 'family' ? 2.0 : lifestyle.household === 'couple' ? 1.8 : 1.0
  const utilitiesFactor =
    lifestyle.household === 'family' ? 1.45 : lifestyle.household === 'couple' ? 1.2 : 1.0

  const defaultRent =
    lifestyle.housing === '3br-family'
      ? c.rent3brFamily
      : lifestyle.housing === '1br-suburb'
        ? c.rent1brSuburb
        : c.rent1brCenter

  const rent =
    customRentOverride != null && Number.isFinite(customRentOverride) && customRentOverride >= 0
      ? round2(customRentOverride)
      : defaultRent

  const groceries = round2(c.groceriesSingle * householdFactor)
  const diningAndLifestyle = round2(c.diningAndLifestyle * (lifestyle.household === 'single' ? 1 : 1.55))
  const transit = round2(c.transitPass * transitFactor)
  const utilities = round2(c.utilitiesAndInternet * utilitiesFactor)
  const healthInsurance = round2(c.healthInsuranceExtra * (lifestyle.household === 'family' ? 2.2 : lifestyle.household === 'couple' ? 1.8 : 1))
  const childcare = lifestyle.household === 'family' && lifestyle.includeChildcare !== false ? c.childcareOrSchooling : 0

  const totalMonthlyLocal = round2(
    rent + groceries + diningAndLifestyle + transit + utilities + healthInsurance + childcare
  )
  const totalMonthlyUsd = convertCurrency(totalMonthlyLocal, city.currency, 'USD')

  return {
    rent,
    groceries,
    diningAndLifestyle,
    transit,
    utilities,
    healthInsurance,
    childcare,
    totalMonthlyLocal,
    totalMonthlyUsd
  }
}

export function buildCitySnapshot(
  city: CityProfile,
  grossAnnualLocal: number,
  lifestyle: LifestyleProfile,
  options: {
    filingStatus?: 'single' | 'married'
    expatTaxRegime?: boolean
    customRentLocal?: number | null
  } = {}
): CityFinancialSnapshot {
  const tax = calculateTax({
    jurisdictionId: city.jurisdictionId,
    grossAnnualLocal,
    filingStatus: options.filingStatus ?? 'single',
    expatTaxRegime: options.expatTaxRegime
  })

  const expenses = computeMonthlyExpenses(city, lifestyle, options.customRentLocal)
  const netMonthlyUsd = convertCurrency(tax.netMonthly, city.currency, 'USD')
  const monthlySavingsLocal = round2(tax.netMonthly - expenses.totalMonthlyLocal)
  const monthlySavingsUsd = round2(netMonthlyUsd - expenses.totalMonthlyUsd)
  const annualSavingsUsd = round2(monthlySavingsUsd * 12)
  const savingsRate = tax.netMonthly > 0 ? round2((monthlySavingsLocal / tax.netMonthly) * 10000) / 10000 : 0
  const fiveYearSavingsUsd = round2(annualSavingsUsd * 5)

  return {
    city,
    tax,
    expenses,
    netMonthlyUsd,
    monthlySavingsLocal,
    monthlySavingsUsd,
    annualSavingsUsd,
    savingsRate,
    fiveYearSavingsUsd
  }
}

/**
 * Deterministic 44-iteration binary search to find the exact gross annual salary in target city
 * needed to match the source city's monthly USD disposable savings after taxes and living costs.
 */
export function findEquivalentSalary(
  fromSnapshot: CityFinancialSnapshot,
  toCity: CityProfile,
  lifestyle: LifestyleProfile,
  options: {
    filingStatus?: 'single' | 'married'
    toExpatRegime?: boolean
  } = {}
): EquivalentSalaryResult {
  const toExpenses = computeMonthlyExpenses(toCity, lifestyle, lifestyle.customRentToLocal)
  const targetMonthlySavingsLocal = convertCurrency(fromSnapshot.monthlySavingsUsd, 'USD', toCity.currency)
  const requiredNetMonthlyLocal = round2(Math.max(0, toExpenses.totalMonthlyLocal + targetMonthlySavingsLocal))
  const requiredNetAnnualLocal = requiredNetMonthlyLocal * 12

  let low = 0
  let high = Math.max(requiredNetAnnualLocal * 2.5, toCity.defaultReferenceSalaryLocal * 5, 1_000_000)

  // Expand upper bound if needed for extreme inputs
  for (let i = 0; i < 8; i++) {
    const check = calculateTax({
      jurisdictionId: toCity.jurisdictionId,
      grossAnnualLocal: high,
      filingStatus: options.filingStatus ?? 'single',
      expatTaxRegime: options.toExpatRegime
    })
    if (check.netAnnual >= requiredNetAnnualLocal) break
    high *= 2
  }

  for (let i = 0; i < 44; i++) {
    const mid = (low + high) / 2
    const tax = calculateTax({
      jurisdictionId: toCity.jurisdictionId,
      grossAnnualLocal: mid,
      filingStatus: options.filingStatus ?? 'single',
      expatTaxRegime: options.toExpatRegime
    })
    if (tax.netAnnual < requiredNetAnnualLocal) {
      low = mid
    } else {
      high = mid
    }
  }

  const requiredGrossLocal = Math.round(high)
  const requiredGrossUsd = convertCurrency(requiredGrossLocal, toCity.currency, 'USD')
  const sourceGrossUsd = convertCurrency(fromSnapshot.tax.grossAnnual, fromSnapshot.city.currency, 'USD')
  const ratioVsSourceGross = sourceGrossUsd > 0 ? round2((requiredGrossUsd / sourceGrossUsd) * 1000) / 1000 : 1

  return {
    requiredGrossLocal,
    requiredGrossUsd,
    ratioVsSourceGross,
    requiredNetMonthlyLocal
  }
}

export function compareCities(input: ComparisonInput): ComparisonResult {
  const fromCity = getCityBySlug(input.fromCitySlug)
  const toCity = getCityBySlug(input.toCitySlug)

  if (!fromCity) throw new Error(`Unknown source city: ${input.fromCitySlug}`)
  if (!toCity) throw new Error(`Unknown target city: ${input.toCitySlug}`)

  const lifestyle: LifestyleProfile = {
    household: input.lifestyle?.household ?? DEFAULT_LIFESTYLE.household,
    housing: input.lifestyle?.housing ?? DEFAULT_LIFESTYLE.housing,
    customRentFromLocal: input.lifestyle?.customRentFromLocal ?? null,
    customRentToLocal: input.lifestyle?.customRentToLocal ?? null,
    includeChildcare: input.lifestyle?.includeChildcare ?? (input.lifestyle?.household === 'family')
  }

  const filingStatus = input.filingStatus ?? (lifestyle.household === 'single' ? 'single' : 'married')

  const fromSnap = buildCitySnapshot(fromCity, input.fromGrossAnnualLocal, lifestyle, {
    filingStatus,
    expatTaxRegime: input.fromExpatRegime,
    customRentLocal: lifestyle.customRentFromLocal
  })

  const equivalent = findEquivalentSalary(fromSnap, toCity, lifestyle, {
    filingStatus,
    toExpatRegime: input.toExpatRegime
  })

  // If target offer is omitted, default to target city's reference salary for realistic comparison
  const toGross =
    input.toGrossAnnualLocal != null && Number.isFinite(input.toGrossAnnualLocal) && input.toGrossAnnualLocal >= 0
      ? input.toGrossAnnualLocal
      : toCity.defaultReferenceSalaryLocal

  const toSnap = buildCitySnapshot(toCity, toGross, lifestyle, {
    filingStatus,
    expatTaxRegime: input.toExpatRegime,
    customRentLocal: lifestyle.customRentToLocal
  })

  const monthlySavingsDiffUsd = round2(toSnap.monthlySavingsUsd - fromSnap.monthlySavingsUsd)
  const annualSavingsDiffUsd = round2(monthlySavingsDiffUsd * 12)
  const fiveYearSavingsDiffUsd = round2(annualSavingsDiffUsd * 5)
  const taxRateDiff = round2((toSnap.tax.effectiveTaxRate - fromSnap.tax.effectiveTaxRate) * 10000) / 10000

  const winner: 'from' | 'to' | 'tie' =
    Math.abs(monthlySavingsDiffUsd) < 50 ? 'tie' : monthlySavingsDiffUsd > 0 ? 'to' : 'from'

  const { verdictEn, verdictZh } = buildVerdictSummary({
    from: fromSnap,
    to: toSnap,
    equivalent,
    monthlySavingsDiffUsd,
    fiveYearSavingsDiffUsd,
    winner
  })

  return {
    from: fromSnap,
    to: toSnap,
    equivalent,
    lifestyle,
    fxDate: FX_RATES.updatedAt,
    monthlySavingsDiffUsd,
    annualSavingsDiffUsd,
    fiveYearSavingsDiffUsd,
    taxRateDiff,
    winner,
    verdictEn,
    verdictZh,
    disclaimer: TAX_DISCLAIMER
  }
}

export function parseCityPairSlug(pairSlug: string): { from: CityProfile; to: CityProfile } | null {
  const idx = pairSlug.indexOf('-vs-')
  if (idx <= 0) return null
  const fromSlug = pairSlug.slice(0, idx)
  const toSlug = pairSlug.slice(idx + 4)
  const from = getCityBySlug(fromSlug)
  const to = getCityBySlug(toSlug)
  if (!from || !to) return null
  return { from, to }
}

export function buildCompareVisualUrl(
  baseUrl: string,
  input: {
    fromCitySlug: string
    toCitySlug: string
    fromGrossAnnualLocal: number
    toGrossAnnualLocal?: number | null
    household?: string
    housing?: string
  }
): string {
  const cleanBase = baseUrl.replace(/\/$/, '')
  const params = new URLSearchParams()
  params.set('fromSalary', String(Math.round(input.fromGrossAnnualLocal)))
  if (input.toGrossAnnualLocal != null) {
    params.set('toSalary', String(Math.round(input.toGrossAnnualLocal)))
  }
  if (input.household && input.household !== 'single') params.set('household', input.household)
  if (input.housing && input.housing !== '1br-center') params.set('housing', input.housing)
  return `${cleanBase}/compare/${input.fromCitySlug}-vs-${input.toCitySlug}?${params.toString()}`
}
