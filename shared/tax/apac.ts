import type { TaxBracket, TaxBreakdown, TaxCalculationInput, TaxLineItem } from '../types/tax'
import { clampNonNegative, computeCappedContribution, computeProgressiveTax, round2 } from './brackets'

// Singapore YA 2025/2026 Resident Income Tax (SGD)
function calculateSingaporeTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const isExpat = input.expatTaxRegime !== false // Default true for cross-border EP holders (exempt from CPF)
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // Employee CPF: 20% capped at SGD 7,400/mo (~88,800/yr) for SC/PR; 0% for Employment Pass expats
  const cpf = isExpat ? 0 : computeCappedContribution(gross, 0.20, 88800)
  const earnedIncomeRelief = 1000
  const taxable = Math.max(0, gross - cpf - earnedIncomeRelief)

  const SG_BRACKETS: TaxBracket[] = [
    { upTo: 20000, rate: 0 },
    { upTo: 30000, rate: 0.02 },
    { upTo: 40000, rate: 0.035 },
    { upTo: 80000, rate: 0.07 },
    { upTo: 120000, rate: 0.115 },
    { upTo: 160000, rate: 0.15 },
    { upTo: 200000, rate: 0.18 },
    { upTo: 240000, rate: 0.19 },
    { upTo: 280000, rate: 0.195 },
    { upTo: 320000, rate: 0.20 },
    { upTo: 500000, rate: 0.22 },
    { upTo: 1000000, rate: 0.23 },
    { upTo: null, rate: 0.24 }
  ]

  const res = computeProgressiveTax(taxable, SG_BRACKETS)
  lineItems.push({ key: 'sg_income', label: 'Singapore Resident Income Tax', amount: res.tax })
  lineItems.push({
    key: 'sg_cpf',
    label: 'CPF Employee Contribution',
    amount: cpf,
    note: isExpat ? '0% for Employment Pass (EP) expats' : '20% capped for Citizens / PRs'
  })

  if (isExpat) {
    warnings.push('Foreign Employment Pass (EP) holders pay 0% CPF; toggle Expat Regime off if you are a Singapore Citizen or Permanent Resident.')
  }

  const totalTax = round2(res.tax + cpf)
  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: 'sg',
    currency: 'SGD',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax: res.tax,
    localOrStateTax: 0,
    socialSecurity: cpf,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: res.marginalRate,
    lineItems,
    warnings,
    sourceName: 'IRAS Singapore YA 2025/2026',
    sourceUrl: 'https://www.iras.gov.sg/taxes/individual-income-tax/basics-of-individual-income-tax/tax-residency-and-tax-rates/individual-income-tax-rates'
  }
}

// Japan 2025/2026 (JPY): National Income Tax + 2.1% Reconstruction + 10% Local Resident Tax + Shakai Hoken
function calculateJapanTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // Employment Income Deduction (給与所得控除)
  let empDeduction = 0
  if (gross <= 1625000) empDeduction = 550000
  else if (gross <= 1800000) empDeduction = gross * 0.4 - 100000
  else if (gross <= 3600000) empDeduction = gross * 0.3 + 80000
  else if (gross <= 6600000) empDeduction = gross * 0.2 + 440000
  else if (gross <= 8500000) empDeduction = gross * 0.1 + 1100000
  else empDeduction = 1950000

  // Social Insurance (Shakai Hoken): Health (~5% cap ~16.68M) + Pension (9.15% cap ~7.8M) + Employment (0.6%)
  const healthIns = computeCappedContribution(gross, 0.05, 16680000)
  const pensionIns = computeCappedContribution(gross, 0.0915, 7800000)
  const empIns = round2(gross * 0.006)
  const socialSecurity = round2(healthIns + pensionIns + empIns)

  const basicDeduction = gross <= 24000000 ? 480000 : 0
  const taxableNat = Math.max(0, gross - empDeduction - socialSecurity - basicDeduction)
  const taxableRes = Math.max(0, gross - empDeduction - socialSecurity - Math.min(430000, basicDeduction))

  const JP_NAT: TaxBracket[] = [
    { upTo: 1950000, rate: 0.05 },
    { upTo: 3300000, rate: 0.10 },
    { upTo: 6950000, rate: 0.20 },
    { upTo: 9000000, rate: 0.23 },
    { upTo: 18000000, rate: 0.33 },
    { upTo: 40000000, rate: 0.40 },
    { upTo: null, rate: 0.45 }
  ]

  const natRes = computeProgressiveTax(taxableNat, JP_NAT)
  const incomeTax = round2(natRes.tax * 1.021) // +2.1% Special Reconstruction Surtax
  const residentTax = round2(taxableRes * 0.10 + (taxableRes > 0 ? 5000 : 0))

  lineItems.push({ key: 'jp_nat', label: 'National Income Tax (+2.1% surtax)', amount: incomeTax })
  lineItems.push({ key: 'jp_res', label: 'Local Resident Tax (住民税 10%)', amount: residentTax })
  lineItems.push({ key: 'jp_social', label: 'Shakai Hoken (Health, Pension, Employment)', amount: socialSecurity })

  warnings.push('Japan Resident Tax Lag Trap: The 10% local resident tax (住民税) is billed starting June of your SECOND year in Japan based on prior-year income—first-year take-home pay looks ~8% higher than Year 2+.')

  const totalTax = round2(incomeTax + residentTax + socialSecurity)
  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: 'jp',
    currency: 'JPY',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax,
    localOrStateTax: residentTax,
    socialSecurity,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: round2(natRes.marginalRate * 1.021 + 0.10),
    lineItems,
    warnings,
    sourceName: 'National Tax Agency Japan (NTA) 2025/2026',
    sourceUrl: 'https://www.nta.go.jp/english/taxes/individual/12019.htm'
  }
}

// South Korea 2025/2026 (KRW)
function calculateKoreaTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // 4 Major Insurances: National Pension 4.5% (capped ~74.04M/yr) + Health 3.545% + Long-term care 0.46% + UI 0.9%
  const pension = computeCappedContribution(gross, 0.045, 74040000)
  const health = round2(gross * 0.04)
  const ui = round2(gross * 0.009)
  const socialSecurity = round2(pension + health + ui)

  // Simplified Earned Income Deduction + personal deduction (~15M avg for mid-high earners)
  const earnedDeduction = Math.min(20000000, gross <= 15000000 ? gross * 0.4 : 7500000 + (gross - 15000000) * 0.05)
  const taxable = Math.max(0, gross - earnedDeduction - socialSecurity - 1500000)

  const KR_BRACKETS: TaxBracket[] = [
    { upTo: 14000000, rate: 0.06 },
    { upTo: 50000000, rate: 0.15 },
    { upTo: 88000000, rate: 0.24 },
    { upTo: 150000000, rate: 0.35 },
    { upTo: 300000000, rate: 0.38 },
    { upTo: 500000000, rate: 0.40 },
    { upTo: 1000000000, rate: 0.42 },
    { upTo: null, rate: 0.45 }
  ]

  let incomeTax = 0
  let localTax = 0
  let marginal = 0.24

  if (input.expatTaxRegime) {
    // Foreign worker flat 19% (+1.9% local = 20.9%) option
    incomeTax = round2(gross * 0.19)
    localTax = round2(incomeTax * 0.10)
    marginal = 0.209
    warnings.push('Korea Foreign Worker Flat Tax (19% + 1.9% local) applied—beneficial primarily for annual incomes above ~KRW 150M.')
  } else {
    const res = computeProgressiveTax(taxable, KR_BRACKETS)
    incomeTax = res.tax
    localTax = round2(incomeTax * 0.10)
    marginal = round2(res.marginalRate * 1.10)
    warnings.push('Foreign employees in South Korea may elect a flat 19% (+1.9% local) tax rate if earning above ~KRW 150M.')
  }

  lineItems.push({ key: 'kr_nat', label: 'National Income Tax', amount: incomeTax })
  lineItems.push({ key: 'kr_local', label: 'Local Income Tax (10% of national)', amount: localTax })
  lineItems.push({ key: 'kr_social', label: '4 Major Social Insurances', amount: socialSecurity })

  const totalTax = round2(incomeTax + localTax + socialSecurity)
  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: 'kr',
    currency: 'KRW',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax,
    localOrStateTax: localTax,
    socialSecurity,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: marginal,
    lineItems,
    warnings,
    sourceName: 'National Tax Service Korea (NTS) 2025/2026',
    sourceUrl: 'https://www.nts.go.kr/english/main.do'
  }
}

// Australia FY 2025-26 Stage 3 Resident Rates (AUD)
function calculateAustraliaTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  const AU_BRACKETS: TaxBracket[] = [
    { upTo: 18200, rate: 0 },
    { upTo: 45000, rate: 0.16 },
    { upTo: 135000, rate: 0.30 },
    { upTo: 190000, rate: 0.37 },
    { upTo: null, rate: 0.45 }
  ]

  const res = computeProgressiveTax(gross, AU_BRACKETS)
  const medicare = gross > 26000 ? round2(gross * 0.02) : 0

  lineItems.push({ key: 'au_income', label: 'Australian Resident Income Tax', amount: res.tax })
  lineItems.push({ key: 'au_medicare', label: 'Medicare Levy (2%)', amount: medicare })

  warnings.push('Employer Superannuation (12% from July 2025) is paid on top of base salary unless your offer is quoted as "Total Package Inclusive of Super".')

  const totalTax = round2(res.tax + medicare)
  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: 'au',
    currency: 'AUD',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax: res.tax,
    localOrStateTax: 0,
    socialSecurity: medicare,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: round2(res.marginalRate + (gross > 26000 ? 0.02 : 0)),
    lineItems,
    warnings,
    sourceName: 'Australian Taxation Office (ATO) FY 2025–26',
    sourceUrl: 'https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents'
  }
}

// China Mainland (Shanghai/Beijing/Shenzhen, CNY)
function calculateChinaTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // Employee Social Insurance + Housing Fund (~10.5% social + 7% housing fund = 17.5%, capped around ¥440k/yr tier-1 base)
  const socialAndHousing = computeCappedContribution(gross, 0.175, 440000)
  const stdDeduction = 60000
  const taxable = Math.max(0, gross - stdDeduction - socialAndHousing)

  const CN_BRACKETS: TaxBracket[] = [
    { upTo: 36000, rate: 0.03 },
    { upTo: 144000, rate: 0.10 },
    { upTo: 300000, rate: 0.20 },
    { upTo: 420000, rate: 0.25 },
    { upTo: 660000, rate: 0.30 },
    { upTo: 960000, rate: 0.35 },
    { upTo: null, rate: 0.45 }
  ]

  const res = computeProgressiveTax(taxable, CN_BRACKETS)
  lineItems.push({ key: 'cn_iit', label: 'Individual Income Tax (个人所得税)', amount: res.tax })
  lineItems.push({ key: 'cn_social', label: 'Social Insurance & Housing Fund (五险一金个人部分)', amount: socialAndHousing, note: 'Tier-1 cap ~¥440k/yr base' })

  warnings.push('Includes ~17.5% employee Social Insurance + Housing Fund (五险一金) capped at Tier-1 city ceiling; note that Housing Fund contributions remain withdrawable personal assets.')

  const totalTax = round2(res.tax + socialAndHousing)
  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: 'cn',
    currency: 'CNY',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax: res.tax,
    localOrStateTax: 0,
    socialSecurity: socialAndHousing,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: res.marginalRate,
    lineItems,
    warnings,
    sourceName: 'State Taxation Administration of China (STA)',
    sourceUrl: 'https://www.chinatax.gov.cn'
  }
}

// Hong Kong 2025/2026 Salaries Tax (HKD): Lower of Progressive or Two-Tier Standard (15%/16%) + MPF
function calculateHongKongTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // MPF: 5% capped at HKD 1,500/mo = HKD 18,000/yr (exempt below HKD 85,200/yr)
  const mpf = gross >= 85200 ? Math.min(18000, round2(gross * 0.05)) : 0
  const netIncome = Math.max(0, gross - mpf)

  // Progressive tax after basic allowance HKD 132,000
  const nci = Math.max(0, netIncome - 132000)
  const HK_PROG: TaxBracket[] = [
    { upTo: 50000, rate: 0.02 },
    { upTo: 100000, rate: 0.06 },
    { upTo: 150000, rate: 0.10 },
    { upTo: 200000, rate: 0.14 },
    { upTo: null, rate: 0.17 }
  ]
  const progRes = computeProgressiveTax(nci, HK_PROG)

  // Two-tier standard rate: 15% on first HKD 5,000,000 + 16% above
  const stdTax = round2(Math.min(netIncome, 5000000) * 0.15 + Math.max(0, netIncome - 5000000) * 0.16)

  const usedStandard = stdTax < progRes.tax
  const incomeTax = usedStandard ? stdTax : progRes.tax

  lineItems.push({
    key: 'hk_salaries',
    label: usedStandard ? 'Hong Kong Salaries Tax (15% Standard Cap)' : 'Hong Kong Salaries Tax (Progressive)',
    amount: incomeTax
  })
  lineItems.push({ key: 'hk_mpf', label: 'Mandatory Provident Fund (MPF)', amount: mpf, note: 'Capped at HKD 18,000/yr' })

  if (usedStandard) {
    warnings.push('Hong Kong 15% Standard Rate Cap triggered: total salaries tax is capped at 15% of net income (16% above HKD 5M).')
  }

  const totalTax = round2(incomeTax + mpf)
  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: 'hk',
    currency: 'HKD',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax,
    localOrStateTax: 0,
    socialSecurity: mpf,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: usedStandard ? (netIncome > 5000000 ? 0.16 : 0.15) : progRes.marginalRate,
    lineItems,
    warnings,
    sourceName: 'Inland Revenue Department Hong Kong (IRD) 2025/2026',
    sourceUrl: 'https://www.ird.gov.hk/eng/tax/ind_s_r.htm'
  }
}

export function calculateApacTax(input: TaxCalculationInput): TaxBreakdown {
  switch (input.jurisdictionId) {
    case 'sg': return calculateSingaporeTax(input)
    case 'jp': return calculateJapanTax(input)
    case 'kr': return calculateKoreaTax(input)
    case 'au': return calculateAustraliaTax(input)
    case 'cn': return calculateChinaTax(input)
    case 'hk': return calculateHongKongTax(input)
    default: throw new Error(`Unsupported APAC jurisdiction: ${input.jurisdictionId}`)
  }
}
