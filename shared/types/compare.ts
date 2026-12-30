import type { CityProfile } from './city'
import type { FilingStatus, TaxBreakdown } from './tax'

export type HouseholdType = 'single' | 'couple' | 'family'
export type HousingType = '1br-center' | '1br-suburb' | '3br-family'

export interface LifestyleProfile {
  household: HouseholdType
  housing: HousingType
  /** Optional user override for monthly rent in source city (local currency) */
  customRentFromLocal?: number | null
  /** Optional user override for monthly rent in target city (local currency) */
  customRentToLocal?: number | null
  /** Include childcare / international schooling when household === 'family' */
  includeChildcare?: boolean
}

export interface ComparisonInput {
  fromCitySlug: string
  toCitySlug: string
  fromGrossAnnualLocal: number
  /** Optional target offer in target city local currency. If omitted, uses equivalent or reference salary */
  toGrossAnnualLocal?: number | null
  filingStatus?: FilingStatus
  fromExpatRegime?: boolean
  toExpatRegime?: boolean
  lifestyle?: Partial<LifestyleProfile>
  displayCurrency?: string
}

export interface MonthlyExpenseBreakdown {
  rent: number
  groceries: number
  diningAndLifestyle: number
  transit: number
  utilities: number
  healthInsurance: number
  childcare: number
  totalMonthlyLocal: number
  totalMonthlyUsd: number
}

export interface CityFinancialSnapshot {
  city: CityProfile
  tax: TaxBreakdown
  expenses: MonthlyExpenseBreakdown
  netMonthlyUsd: number
  monthlySavingsLocal: number
  monthlySavingsUsd: number
  annualSavingsUsd: number
  savingsRate: number
  fiveYearSavingsUsd: number
}

export interface EquivalentSalaryResult {
  /** Required gross annual salary in target city local currency to match source city monthly USD savings */
  requiredGrossLocal: number
  /** Equivalent USD value of required gross salary */
  requiredGrossUsd: number
  /** Required gross salary as a percentage of source salary (USD-normalized) */
  ratioVsSourceGross: number
  /** Equivalent net monthly in target city local currency */
  requiredNetMonthlyLocal: number
}

export interface ComparisonResult {
  from: CityFinancialSnapshot
  to: CityFinancialSnapshot
  equivalent: EquivalentSalaryResult
  lifestyle: LifestyleProfile
  fxDate: string
  /** Positive means target city leaves MORE monthly disposable savings (in USD) */
  monthlySavingsDiffUsd: number
  annualSavingsDiffUsd: number
  fiveYearSavingsDiffUsd: number
  /** Effective tax rate difference (to - from, negative means target city has lower tax) */
  taxRateDiff: number
  /** Winner city slug based on monthly disposable savings, or 'tie' if within $50/mo */
  winner: 'from' | 'to' | 'tie'
  verdictEn: string
  verdictZh: string
  disclaimer: string
}
