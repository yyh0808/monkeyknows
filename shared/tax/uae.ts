import type { TaxBreakdown, TaxCalculationInput } from '../types/tax'
import { clampNonNegative, round2 } from './brackets'

// UAE / Dubai: 0% Personal Income Tax for salaried employees (AED)
export function calculateUaeTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)

  return {
    jurisdictionId: 'ae',
    currency: 'AED',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax: 0,
    localOrStateTax: 0,
    socialSecurity: 0,
    totalTax: 0,
    netAnnual: round2(gross),
    netMonthly: round2(gross / 12),
    effectiveTaxRate: 0,
    marginalTaxRate: 0,
    lineItems: [
      { key: 'ae_income', label: 'UAE Personal Income Tax', amount: 0, note: '0% personal income tax on employment salary' }
    ],
    warnings: [
      'Dubai has 0% personal income tax on wages, but expats do not receive state pensions—factor in personal retirement savings and employer-provided health insurance/schooling allowances.'
    ],
    sourceName: 'UAE Federal Tax Authority 2025/2026',
    sourceUrl: 'https://tax.gov.ae'
  }
}
