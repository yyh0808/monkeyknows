import type { TaxBracket, TaxBreakdown, TaxCalculationInput, TaxLineItem } from '../types/tax'
import { clampNonNegative, computeCappedContribution, computeProgressiveTax, round2 } from './brackets'

// 2025/2026 US Federal IRS Brackets (Standard Deduction + Progressive Brackets)
const US_FED_SINGLE: TaxBracket[] = [
  { upTo: 11925, rate: 0.10 },
  { upTo: 48475, rate: 0.12 },
  { upTo: 103350, rate: 0.22 },
  { upTo: 197300, rate: 0.24 },
  { upTo: 250525, rate: 0.32 },
  { upTo: 626350, rate: 0.35 },
  { upTo: null, rate: 0.37 }
]

const US_FED_MARRIED: TaxBracket[] = [
  { upTo: 23850, rate: 0.10 },
  { upTo: 96950, rate: 0.12 },
  { upTo: 206700, rate: 0.22 },
  { upTo: 394600, rate: 0.24 },
  { upTo: 501050, rate: 0.32 },
  { upTo: 751600, rate: 0.35 },
  { upTo: null, rate: 0.37 }
]

// California State Income Tax Brackets (Single; Married approx 2x thresholds)
const CA_SINGLE: TaxBracket[] = [
  { upTo: 10756, rate: 0.01 },
  { upTo: 25499, rate: 0.02 },
  { upTo: 40245, rate: 0.04 },
  { upTo: 55866, rate: 0.06 },
  { upTo: 70606, rate: 0.08 },
  { upTo: 360659, rate: 0.093 },
  { upTo: 432787, rate: 0.103 },
  { upTo: 721314, rate: 0.113 },
  { upTo: 1000000, rate: 0.123 },
  { upTo: null, rate: 0.133 }
]

// New York State Income Tax Brackets (Single)
const NY_SINGLE: TaxBracket[] = [
  { upTo: 8500, rate: 0.04 },
  { upTo: 11700, rate: 0.045 },
  { upTo: 13900, rate: 0.0525 },
  { upTo: 80650, rate: 0.055 },
  { upTo: 215400, rate: 0.06 },
  { upTo: 1077550, rate: 0.0685 },
  { upTo: 5000000, rate: 0.0965 },
  { upTo: null, rate: 0.109 }
]

// NYC Local Resident Income Tax (Single)
const NYC_SINGLE: TaxBracket[] = [
  { upTo: 12000, rate: 0.03078 },
  { upTo: 25000, rate: 0.03762 },
  { upTo: 50000, rate: 0.03819 },
  { upTo: null, rate: 0.03876 }
]

function scaleBrackets(brackets: TaxBracket[], factor: number): TaxBracket[] {
  return brackets.map(b => ({
    upTo: b.upTo == null ? null : Math.round(b.upTo * factor),
    rate: b.rate
  }))
}

export function calculateUsTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const married = input.filingStatus === 'married'
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // Federal Income Tax
  const fedStdDeduction = married ? 30000 : 15000
  const fedTaxable = Math.max(0, gross - fedStdDeduction)
  const fedRes = computeProgressiveTax(fedTaxable, married ? US_FED_MARRIED : US_FED_SINGLE)
  lineItems.push({ key: 'us_federal', label: 'Federal Income Tax', amount: fedRes.tax })

  // FICA: Social Security (6.2% up to $176,100) + Medicare (1.45% + 0.9% over $200k/$250k)
  const ssTax = computeCappedContribution(gross, 0.062, 176100)
  const medicareBase = round2(gross * 0.0145)
  const medicareAddThreshold = married ? 250000 : 200000
  const medicareAdditional = gross > medicareAddThreshold ? round2((gross - medicareAddThreshold) * 0.009) : 0
  let socialSecurity = round2(ssTax + medicareBase + medicareAdditional)
  lineItems.push({ key: 'us_ss', label: 'Social Security (OASDI)', amount: ssTax, note: 'Capped at $176,100 wage base' })
  lineItems.push({ key: 'us_medicare', label: 'Medicare & Additional Medicare', amount: round2(medicareBase + medicareAdditional) })

  let stateLocalTax = 0
  let stateMarginal = 0
  let sourceName = 'IRS 2025/2026 Tax Brackets'
  let sourceUrl = 'https://www.irs.gov/filing/federal-income-tax-rates-and-brackets'

  if (input.jurisdictionId === 'us-ca') {
    const caDeduction = married ? 11080 : 5540
    const caRes = computeProgressiveTax(Math.max(0, gross - caDeduction), married ? scaleBrackets(CA_SINGLE, 2) : CA_SINGLE)
    stateLocalTax = caRes.tax
    stateMarginal = caRes.marginalRate
    // CA SDI (1.2% uncapped since 2024)
    const caSdi = round2(gross * 0.012)
    socialSecurity = round2(socialSecurity + caSdi)
    lineItems.push({ key: 'us_ca_state', label: 'California State Income Tax', amount: caRes.tax })
    lineItems.push({ key: 'us_ca_sdi', label: 'California SDI (1.2%, uncapped)', amount: caSdi })
    warnings.push('California SDI (1.2%) has no wage cap and California taxes capital gains/RSUs as ordinary income.')
    sourceName = 'IRS & California FTB 2025/2026'
  } else if (input.jurisdictionId === 'us-ny-nyc') {
    const nyDeduction = married ? 16050 : 8000
    const nyTaxable = Math.max(0, gross - nyDeduction)
    const nyRes = computeProgressiveTax(nyTaxable, married ? scaleBrackets(NY_SINGLE, 1.8) : NY_SINGLE)
    const nycRes = computeProgressiveTax(nyTaxable, married ? scaleBrackets(NYC_SINGLE, 1.8) : NYC_SINGLE)
    stateLocalTax = round2(nyRes.tax + nycRes.tax)
    stateMarginal = nyRes.marginalRate + nycRes.marginalRate
    lineItems.push({ key: 'us_ny_state', label: 'New York State Tax', amount: nyRes.tax })
    lineItems.push({ key: 'us_nyc_local', label: 'New York City Resident Tax', amount: nycRes.tax })
    warnings.push('Living inside NYC adds a 3.08%–3.88% city resident tax on top of New York State tax.')
    sourceName = 'IRS & NY Dept. of Taxation 2025/2026'
  } else if (input.jurisdictionId === 'us-wa') {
    // WA has 0% state income tax, plus WA Cares (0.58%) & PFML (~0.6% capped at SS cap)
    const waCares = round2(gross * 0.0058)
    const waPfml = computeCappedContribution(gross, 0.006, 176100)
    socialSecurity = round2(socialSecurity + waCares + waPfml)
    lineItems.push({ key: 'us_wa_payroll', label: 'WA Cares & Paid Family Leave', amount: round2(waCares + waPfml) })
    warnings.push('Washington has 0% state wage income tax, though WA Cares (0.58%) and a 7% tax on capital gains over $270k apply.')
  } else if (input.jurisdictionId === 'us-tx') {
    warnings.push('Texas has 0% state personal income tax, though property taxes (~1.6%–2.2% for homeowners) are higher than the US average.')
  } else if (input.jurisdictionId === 'us-fl') {
    warnings.push('Florida has 0% state personal income tax, though hurricane/homeowners and auto insurance costs in South Florida are above the US average.')
  } else if (input.jurisdictionId === 'us-ma') {
    // Massachusetts: 5% flat income tax + 4% Fair Share surtax above $1,083,150 + PFML (~0.46% capped at SS cap)
    const maExemption = married ? 8800 : 4400
    const maTaxable = Math.max(0, gross - maExemption)
    const maBase = round2(maTaxable * 0.05)
    const maSurtax = maTaxable > 1083150 ? round2((maTaxable - 1083150) * 0.04) : 0
    stateLocalTax = round2(maBase + maSurtax)
    stateMarginal = maTaxable > 1083150 ? 0.09 : 0.05
    const maPfml = computeCappedContribution(gross, 0.0046, 176100)
    socialSecurity = round2(socialSecurity + maPfml)
    lineItems.push({ key: 'us_ma_state', label: 'Massachusetts State Tax (5% flat)', amount: stateLocalTax })
    lineItems.push({ key: 'us_ma_pfml', label: 'Massachusetts PFML', amount: maPfml })
    sourceName = 'IRS & Massachusetts DOR 2025/2026'
  } else if (input.jurisdictionId === 'us-il') {
    // Illinois: 4.95% flat state income tax (personal exemption $2,775 / $5,550)
    const ilExemption = married ? 5550 : 2775
    const ilTaxable = Math.max(0, gross - ilExemption)
    stateLocalTax = round2(ilTaxable * 0.0495)
    stateMarginal = 0.0495
    lineItems.push({ key: 'us_il_state', label: 'Illinois State Tax (4.95% flat)', amount: stateLocalTax })
    warnings.push('Illinois applies a flat 4.95% state income tax with no local Chicago wage tax, though Cook County sales and property taxes are elevated.')
    sourceName = 'IRS & Illinois DOR 2025/2026'
  }

  const totalTax = round2(fedRes.tax + stateLocalTax + socialSecurity)
  const netAnnual = round2(Math.max(0, gross - totalTax))
  const effectiveTaxRate = gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0

  return {
    jurisdictionId: input.jurisdictionId,
    currency: 'USD',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax: fedRes.tax,
    localOrStateTax: stateLocalTax,
    socialSecurity,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate,
    marginalTaxRate: round2(fedRes.marginalRate + stateMarginal + (gross > medicareAddThreshold ? 0.0235 : 0.0145)),
    lineItems,
    warnings,
    sourceName,
    sourceUrl
  }
}
