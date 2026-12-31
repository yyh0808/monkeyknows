import type { TaxBracket, TaxBreakdown, TaxCalculationInput, TaxLineItem } from '../types/tax'
import { clampNonNegative, computeCappedContribution, computeProgressiveTax, round2 } from './brackets'

// UK 2025/2026 (England/Wales/NI) Income Tax & National Insurance (GBP)
function calculateUkTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // Personal allowance £12,570 — tapers by £1 for every £2 above £100,000 (60% marginal trap!)
  const taperReduction = gross > 100000 ? Math.min(12570, (gross - 100000) * 0.5) : 0
  const personalAllowance = Math.max(0, 12570 - taperReduction)
  const taxable = Math.max(0, gross - personalAllowance)

  // Band widths: Basic £37,700 @ 20%, Higher up to £125,140 @ 40%, Additional @ 45%
  const basicBand = Math.min(taxable, 37700)
  const higherCap = Math.max(0, 125140 - personalAllowance)
  const higherBand = Math.max(0, Math.min(taxable, higherCap) - 37700)
  const additionalBand = Math.max(0, taxable - higherCap)
  const incomeTax = round2(basicBand * 0.20 + higherBand * 0.40 + additionalBand * 0.45)

  // Employee Class 1 National Insurance: 8% (£12,570–£50,270) + 2% (>£50,270)
  const niMain = computeCappedContribution(gross, 0.08, 50270, 12570)
  const niUpper = gross > 50270 ? round2((gross - 50270) * 0.02) : 0
  const socialSecurity = round2(niMain + niUpper)

  lineItems.push({ key: 'uk_income', label: 'UK Income Tax', amount: incomeTax, note: `Personal allowance: £${Math.round(personalAllowance).toLocaleString()}` })
  lineItems.push({ key: 'uk_ni', label: 'National Insurance (Class 1)', amount: socialSecurity })

  let marginal = 0.20
  if (gross > 125140) marginal = 0.47
  else if (gross > 100000) {
    marginal = 0.62 // 40% + 20% allowance taper + 2% NI
    warnings.push('UK £100,000–£125,140 Tax Trap: Personal Allowance tapers away, creating an effective 60% income tax (62% with NI) marginal band.')
  } else if (gross > 50270) marginal = 0.42
  else if (gross > 12570) marginal = 0.28

  const totalTax = round2(incomeTax + socialSecurity)
  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: 'uk',
    currency: 'GBP',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax,
    localOrStateTax: 0,
    socialSecurity,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: marginal,
    lineItems,
    warnings,
    sourceName: 'HMRC 2025/2026 Tax Rates',
    sourceUrl: 'https://www.gov.uk/income-tax-rates'
  }
}

// Germany 2025/2026 (Steuerklasse I / III simplified, EUR)
function calculateGermanyTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const married = input.filingStatus === 'married'
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // Employee social security (approx 2025/2026 rates & caps)
  const pension = computeCappedContribution(gross, 0.093, 96600)
  const unemployment = computeCappedContribution(gross, 0.013, 96600)
  const health = computeCappedContribution(gross, 0.0855, 66150) // 7.3% + ~1.25% Zusatzbeitrag
  const care = computeCappedContribution(gross, 0.024, 66150) // childless standard rate
  const socialSecurity = round2(pension + unemployment + health + care)

  // Deductible portion of social security + standard employee deduction (€1,230)
  const taxableBase = Math.max(0, gross - 1230 - (pension + health + care))
  const evalIncome = married ? taxableBase / 2 : taxableBase

  // § 32a EStG piecewise progressive formula (2025 thresholds)
  const computeESt = (zve: number): { tax: number; marginal: number } => {
    if (zve <= 12096) return { tax: 0, marginal: 0 }
    if (zve <= 17443) {
      const y = (zve - 12096) / 10000
      return { tax: (932.3 * y + 1400) * y, marginal: 0.14 + 0.10 * ((zve - 12096) / 5347) }
    }
    if (zve <= 68480) {
      const z = (zve - 17443) / 10000
      return { tax: (176.64 * z + 2397) * z + 1015.13, marginal: 0.24 + 0.18 * ((zve - 17443) / 51037) }
    }
    if (zve <= 277825) {
      return { tax: 0.42 * zve - 10911.92, marginal: 0.42 }
    }
    return { tax: 0.45 * zve - 19246.67, marginal: 0.45 }
  }

  const singleRes = computeESt(evalIncome)
  const incomeTax = round2(married ? singleRes.tax * 2 : singleRes.tax)
  // Solidaritätszuschlag (5.5% above €19,950 / €39,900 income tax threshold)
  const soliThreshold = married ? 39900 : 19950
  const soli = incomeTax > soliThreshold ? round2(Math.min((incomeTax - soliThreshold) * 0.119, incomeTax * 0.055)) : 0

  lineItems.push({ key: 'de_income', label: 'Income Tax (Einkommensteuer)', amount: incomeTax })
  if (soli > 0) lineItems.push({ key: 'de_soli', label: 'Solidarity Surcharge (Soli)', amount: soli })
  lineItems.push({ key: 'de_social', label: 'Social Security (Pension, Health, Care, UI)', amount: socialSecurity })

  warnings.push('Assumes no Church Tax (Kirchensteuer, which adds 8%–9% of income tax if registered with a church).')

  const totalTax = round2(incomeTax + soli + socialSecurity)
  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: 'de',
    currency: 'EUR',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax: round2(incomeTax + soli),
    localOrStateTax: 0,
    socialSecurity,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: round2(singleRes.marginal),
    lineItems,
    warnings,
    sourceName: 'BMF Germany (§32a EStG) 2025/2026',
    sourceUrl: 'https://www.bundesfinanzministerium.de'
  }
}

// Netherlands 2025/2026 Box 1 + Tax Credits + 30% Ruling option (EUR)
function calculateNetherlandsTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // 30% Ruling (27%/30% tax-free allowance for qualifying highly skilled migrants, subject to salary floor ~€66k gross)
  const qualifies30 = Boolean(input.expatTaxRegime && gross >= 50000)
  const taxable = qualifies30 ? round2(gross * 0.70) : gross
  if (qualifies30) {
    warnings.push('30% Ruling applied: 30% of gross salary treated as tax-free allowance (available up to 5 years for eligible expats; scheduled step-down to 27% from 2027).')
  } else {
    warnings.push('Standard Dutch Box 1 rates applied. Eligible skilled migrants may toggle the 30% Ruling for substantial tax savings.')
  }

  // Box 1 combines income tax + national insurance (volksverzekeringen)
  const NL_BRACKETS: TaxBracket[] = [
    { upTo: 38441, rate: 0.3582 },
    { upTo: 76817, rate: 0.3748 },
    { upTo: null, rate: 0.495 }
  ]
  const raw = computeProgressiveTax(taxable, NL_BRACKETS)

  // General tax credit (Algemene heffingskorting) tapers down from €3,068
  const genCredit = taxable <= 28406
    ? 3068
    : Math.max(0, 3068 - (taxable - 28406) * 0.06337)
  // Labour tax credit (Arbeidskorting) peaks ~€5,599 around €43k and tapers above €43,071
  const labCredit = taxable <= 43071
    ? Math.min(5599, taxable * 0.13)
    : Math.max(0, 5599 - (taxable - 43071) * 0.0651)

  const totalTax = round2(Math.max(0, raw.tax - genCredit - labCredit))
  // Approx split: national social insurance is ~27.65% on first €38,441 (capped ~€10,628)
  const socialPart = round2(Math.min(totalTax, computeCappedContribution(taxable, 0.2765, 38441)))
  const incomePart = round2(Math.max(0, totalTax - socialPart))

  lineItems.push({ key: 'nl_box1', label: 'Box 1 Income Tax (after credits)', amount: incomePart })
  lineItems.push({ key: 'nl_social', label: 'National Insurance (AOW/ANW/WLZ)', amount: socialPart })

  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: 'nl',
    currency: 'EUR',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax: incomePart,
    localOrStateTax: 0,
    socialSecurity: socialPart,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: round2(qualifies30 ? raw.marginalRate * 0.7 : raw.marginalRate),
    lineItems,
    warnings,
    sourceName: 'Belastingdienst Netherlands 2025/2026',
    sourceUrl: 'https://www.belastingdienst.nl'
  }
}

// Switzerland — Canton & City of Zurich (CHF)
function calculateZurichTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const married = input.filingStatus === 'married'
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // Employee social security: AHV/IV/EO (5.3%) + ALV (1.1% up to 148,200) + BVG Pillar 2 (~5% avg)
  const ahv = round2(gross * 0.053)
  const alv = computeCappedContribution(gross, 0.011, 148200)
  const bvg = computeCappedContribution(gross, 0.05, 88200, 25725)
  const socialSecurity = round2(ahv + alv + bvg)

  const taxable = Math.max(0, gross - socialSecurity - (married ? 8000 : 4000))

  // Direct Federal Tax (Single simplified)
  const CH_FED: TaxBracket[] = [
    { upTo: 15000, rate: 0 },
    { upTo: 32800, rate: 0.0077 },
    { upTo: 42900, rate: 0.0088 },
    { upTo: 57200, rate: 0.0264 },
    { upTo: 75200, rate: 0.0297 },
    { upTo: 81000, rate: 0.0594 },
    { upTo: 107400, rate: 0.066 },
    { upTo: 139600, rate: 0.088 },
    { upTo: 182600, rate: 0.11 },
    { upTo: null, rate: 0.115 }
  ]
  // Canton + City of Zurich combined multiplier (~2.19x base state tariff)
  const ZH_COMBINED: TaxBracket[] = [
    { upTo: 6900, rate: 0 },
    { upTo: 11800, rate: 0.044 },
    { upTo: 16600, rate: 0.066 },
    { upTo: 24500, rate: 0.088 },
    { upTo: 34100, rate: 0.11 },
    { upTo: 45100, rate: 0.132 },
    { upTo: 59100, rate: 0.154 },
    { upTo: 77500, rate: 0.176 },
    { upTo: 109400, rate: 0.198 },
    { upTo: 142300, rate: 0.22 },
    { upTo: 194800, rate: 0.242 },
    { upTo: 263300, rate: 0.264 },
    { upTo: null, rate: 0.285 }
  ]

  const fedRes = computeProgressiveTax(married ? taxable * 0.85 : taxable, CH_FED)
  const zhRes = computeProgressiveTax(married ? taxable * 0.85 : taxable, ZH_COMBINED)

  lineItems.push({ key: 'ch_fed', label: 'Swiss Direct Federal Tax', amount: fedRes.tax })
  lineItems.push({ key: 'ch_zh', label: 'Zurich Cantonal & Municipal Tax', amount: zhRes.tax })
  lineItems.push({ key: 'ch_social', label: 'AHV/ALV & Pillar 2 Pension', amount: socialSecurity })

  warnings.push('Mandatory Swiss private health insurance (KVG, ~CHF 380–500/mo) is paid post-tax and included in living expenses.')

  const totalTax = round2(fedRes.tax + zhRes.tax + socialSecurity)
  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: 'ch-zh',
    currency: 'CHF',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax: fedRes.tax,
    localOrStateTax: zhRes.tax,
    socialSecurity,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: round2(fedRes.marginalRate + zhRes.marginalRate),
    lineItems,
    warnings,
    sourceName: 'Swiss FTA & Canton Zurich Tax Office 2025/2026',
    sourceUrl: 'https://www.estv.admin.ch'
  }
}

// Spain (Madrid & Catalonia/Barcelona, EUR)
function calculateSpainTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const isMadrid = input.jurisdictionId === 'es-md'
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // Employee Social Security: 6.47% capped at ~€58,914/yr
  const socialSecurity = computeCappedContribution(gross, 0.0647, 58914)

  // Beckham Law option: flat 24% up to €600,000 for qualifying inbound expats
  if (input.expatTaxRegime) {
    const flatBase = Math.min(gross, 600000)
    const excess = Math.max(0, gross - 600000)
    const incomeTax = round2(flatBase * 0.24 + excess * 0.47)
    const totalTax = round2(incomeTax + socialSecurity)
    const netAnnual = round2(Math.max(0, gross - totalTax))
    lineItems.push({ key: 'es_beckham', label: 'Spain Beckham Law Flat Tax (24%)', amount: incomeTax })
    lineItems.push({ key: 'es_social', label: 'Spanish Social Security (6.47% capped)', amount: socialSecurity })
    warnings.push('Beckham Law (Special Expat Tax Regime) applied: flat 24% tax on Spanish-source income up to €600k for up to 6 years.')

    return {
      jurisdictionId: input.jurisdictionId,
      currency: 'EUR',
      taxYear: 2026,
      grossAnnual: gross,
      incomeTax,
      localOrStateTax: 0,
      socialSecurity,
      totalTax,
      netAnnual,
      netMonthly: round2(netAnnual / 12),
      effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
      marginalTaxRate: gross > 600000 ? 0.47 : 0.24,
      lineItems,
      warnings,
      sourceName: 'Agencia Tributaria Spain (IRPF) 2025/2026',
      sourceUrl: 'https://sede.agenciatributaria.gob.es'
    }
  }

  const taxable = Math.max(0, gross - socialSecurity - 2000 - 5550)
  const ES_MADRID: TaxBracket[] = [
    { upTo: 12450, rate: 0.18 },
    { upTo: 20200, rate: 0.227 },
    { upTo: 35200, rate: 0.283 },
    { upTo: 60000, rate: 0.359 },
    { upTo: 300000, rate: 0.43 },
    { upTo: null, rate: 0.45 }
  ]
  const ES_CATALONIA: TaxBracket[] = [
    { upTo: 12450, rate: 0.20 },
    { upTo: 20200, rate: 0.24 },
    { upTo: 35200, rate: 0.30 },
    { upTo: 60000, rate: 0.37 },
    { upTo: 90000, rate: 0.44 },
    { upTo: 120000, rate: 0.46 },
    { upTo: 175000, rate: 0.48 },
    { upTo: null, rate: 0.50 }
  ]

  const res = computeProgressiveTax(taxable, isMadrid ? ES_MADRID : ES_CATALONIA)
  const statePart = round2(res.tax * 0.5)
  const regionalPart = round2(res.tax - statePart)

  lineItems.push({ key: 'es_state', label: 'IRPF National Income Tax', amount: statePart })
  lineItems.push({ key: 'es_regional', label: isMadrid ? 'Madrid Regional IRPF' : 'Catalonia Regional IRPF', amount: regionalPart })
  lineItems.push({ key: 'es_social', label: 'Spanish Social Security (6.47% capped)', amount: socialSecurity })
  warnings.push('New inbound employees to Spain may qualify for the Beckham Law (flat 24% rate up to €600k)—toggle Expat Tax Regime to compare.')

  const totalTax = round2(res.tax + socialSecurity)
  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: input.jurisdictionId,
    currency: 'EUR',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax: statePart,
    localOrStateTax: regionalPart,
    socialSecurity,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: res.marginalRate,
    lineItems,
    warnings,
    sourceName: 'Agencia Tributaria Spain (IRPF) 2025/2026',
    sourceUrl: 'https://sede.agenciatributaria.gob.es'
  }
}

// France 2025/2026 (Paris, EUR): Cotisations Sociales + CSG/CRDS + Impôt sur le Revenu
function calculateFranceTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const married = input.filingStatus === 'married'
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // Employee social contributions (~21.5% on typical private-sector salary, slightly tapered at high ceilings)
  const baseSocial = computeCappedContribution(gross, 0.125, 188400) // Pension/AGIRC-ARRCO & social caps
  const csgCrds = round2(gross * 0.9825 * 0.097) // 9.2% CSG + 0.5% CRDS on 98.25% gross
  const socialSecurity = round2(baseSocial + csgCrds)

  // Net imposable: gross - deductible social (~18.6% effective deductible) - 10% standard expense deduction (capped €14,171)
  const deductibleSocial = round2(baseSocial + gross * 0.9825 * 0.068)
  const netBeforeStd = Math.max(0, gross - deductibleSocial)
  const stdDeduction = Math.min(14171, Math.max(495, netBeforeStd * 0.10))
  const taxableTotal = Math.max(0, netBeforeStd - stdDeduction)

  // Quotient familial: 1 part single, 2 parts married
  const parts = married ? 2 : 1
  const perPart = taxableTotal / parts

  const FR_BRACKETS: TaxBracket[] = [
    { upTo: 11497, rate: 0 },
    { upTo: 29315, rate: 0.11 },
    { upTo: 83823, rate: 0.30 },
    { upTo: 180294, rate: 0.41 },
    { upTo: null, rate: 0.45 }
  ]
  const partRes = computeProgressiveTax(perPart, FR_BRACKETS)
  const incomeTax = round2(partRes.tax * parts)

  lineItems.push({ key: 'fr_ir', label: 'Income Tax (Impôt sur le Revenu)', amount: incomeTax })
  lineItems.push({ key: 'fr_social', label: 'Social Contributions & CSG/CRDS', amount: socialSecurity })
  warnings.push('France deducts ~21%–23% employee social security & CSG/CRDS before income tax, funding comprehensive public healthcare (Sécurité Sociale) and pension benefits.')

  const totalTax = round2(incomeTax + socialSecurity)
  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: 'fr',
    currency: 'EUR',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax,
    localOrStateTax: 0,
    socialSecurity,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: partRes.marginalRate,
    lineItems,
    warnings,
    sourceName: 'DGFiP France (Barème IR) 2025/2026',
    sourceUrl: 'https://www.impots.gouv.fr'
  }
}

// Ireland 2025/2026 (Dublin, EUR): Income Tax (20%/40%) + USC + PRSI (4.1%)
function calculateIrelandTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const married = input.filingStatus === 'married'
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // Standard rate cutoff: €44,000 single (€53,000 married single-earner)
  const cutoff = married ? 53000 : 44000
  const rawIncomeTax = round2(Math.min(gross, cutoff) * 0.20 + Math.max(0, gross - cutoff) * 0.40)
  // Personal (€2,000 / €4,000) + Employee PAYE credit (€2,000)
  const credits = married ? 6000 : 4000
  const incomeTax = round2(Math.max(0, rawIncomeTax - credits))

  // Universal Social Charge (USC 2025/2026)
  const USC_BRACKETS: TaxBracket[] = [
    { upTo: 12012, rate: 0.005 },
    { upTo: 27382, rate: 0.02 },
    { upTo: 70044, rate: 0.03 },
    { upTo: null, rate: 0.08 }
  ]
  const usc = gross > 13000 ? computeProgressiveTax(gross, USC_BRACKETS).tax : 0

  // Employee Class A PRSI (4.1% above €18,304/yr)
  const prsi = gross > 18304 ? round2(gross * 0.041) : 0
  const socialSecurity = round2(usc + prsi)

  lineItems.push({ key: 'ie_income', label: 'Irish Income Tax (20% / 40% after credits)', amount: incomeTax })
  lineItems.push({ key: 'ie_usc', label: 'Universal Social Charge (USC)', amount: usc })
  lineItems.push({ key: 'ie_prsi', label: 'PRSI Social Insurance (4.1%)', amount: prsi })
  warnings.push('Ireland hits the 52.1% combined marginal band (40% IT + 8% USC + 4.1% PRSI) quickly above €70,044, and Dublin rents remain among Europe\'s tightest.')

  const totalTax = round2(incomeTax + socialSecurity)
  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: 'ie',
    currency: 'EUR',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax,
    localOrStateTax: 0,
    socialSecurity,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: gross > 70044 ? 0.521 : gross > cutoff ? 0.471 : 0.261,
    lineItems,
    warnings,
    sourceName: 'Revenue Ireland 2025/2026',
    sourceUrl: 'https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/tax-relief-charts/index.aspx'
  }
}

// Portugal 2025/2026 (Lisbon, EUR): Progressive IRS + 11% Social Security + IFICI/NHR 20% Expat Option
function calculatePortugalTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // Employee Social Security: flat 11% uncapped
  const socialSecurity = round2(gross * 0.11)

  if (input.expatTaxRegime) {
    // IFICI (NHR 2.0) flat 20% on qualifying high-value tech/research income
    const incomeTax = round2(gross * 0.20)
    const totalTax = round2(incomeTax + socialSecurity)
    const netAnnual = round2(Math.max(0, gross - totalTax))
    lineItems.push({ key: 'pt_ifici', label: 'Portugal IFICI / NHR 2.0 Flat Tax (20%)', amount: incomeTax })
    lineItems.push({ key: 'pt_social', label: 'Social Security (Segurança Social 11%)', amount: socialSecurity })
    warnings.push('IFICI (NHR 2.0) flat 20% rate applied for qualifying scientific/tech/R&D roles (valid up to 10 years for new tax residents).')

    return {
      jurisdictionId: 'pt',
      currency: 'EUR',
      taxYear: 2026,
      grossAnnual: gross,
      incomeTax,
      localOrStateTax: 0,
      socialSecurity,
      totalTax,
      netAnnual,
      netMonthly: round2(netAnnual / 12),
      effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
      marginalTaxRate: 0.31,
      lineItems,
      warnings,
      sourceName: 'Autoridade Tributária Portugal (IRS) 2025/2026',
      sourceUrl: 'https://info.portaldasfinancas.gov.pt'
    }
  }

  const specificDeduction = Math.max(4350.24, socialSecurity)
  const taxable = Math.max(0, gross - specificDeduction)

  const PT_BRACKETS: TaxBracket[] = [
    { upTo: 8059, rate: 0.13 },
    { upTo: 12160, rate: 0.165 },
    { upTo: 17233, rate: 0.22 },
    { upTo: 22306, rate: 0.25 },
    { upTo: 28400, rate: 0.32 },
    { upTo: 41629, rate: 0.355 },
    { upTo: 44987, rate: 0.435 },
    { upTo: 83696, rate: 0.45 },
    { upTo: null, rate: 0.48 }
  ]

  const res = computeProgressiveTax(taxable, PT_BRACKETS)
  const solidarity = taxable > 250000
    ? round2((250000 - 80000) * 0.025 + (taxable - 250000) * 0.05)
    : taxable > 80000
      ? round2((taxable - 80000) * 0.025)
      : 0
  const incomeTax = round2(res.tax + solidarity)

  lineItems.push({ key: 'pt_irs', label: 'Portuguese IRS Income Tax', amount: incomeTax })
  lineItems.push({ key: 'pt_social', label: 'Social Security (Segurança Social 11%)', amount: socialSecurity })
  warnings.push('Standard Portuguese IRS reaches 45%–48% quickly above €45k; qualifying tech/research newcomers may toggle the 20% IFICI (NHR 2.0) Expat Regime.')

  const totalTax = round2(incomeTax + socialSecurity)
  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: 'pt',
    currency: 'EUR',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax,
    localOrStateTax: 0,
    socialSecurity,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: round2(res.marginalRate + 0.11),
    lineItems,
    warnings,
    sourceName: 'Autoridade Tributária Portugal (IRS) 2025/2026',
    sourceUrl: 'https://info.portaldasfinancas.gov.pt'
  }
}

export function calculateEuropeTax(input: TaxCalculationInput): TaxBreakdown {
  switch (input.jurisdictionId) {
    case 'uk': return calculateUkTax(input)
    case 'de': return calculateGermanyTax(input)
    case 'nl': return calculateNetherlandsTax(input)
    case 'ch-zh': return calculateZurichTax(input)
    case 'es-md':
    case 'es-ct': return calculateSpainTax(input)
    case 'fr': return calculateFranceTax(input)
    case 'ie': return calculateIrelandTax(input)
    case 'pt': return calculatePortugalTax(input)
    default: throw new Error(`Unsupported European jurisdiction: ${input.jurisdictionId}`)
  }
}
