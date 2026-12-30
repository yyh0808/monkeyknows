import type { TaxBracket, TaxBreakdown, TaxCalculationInput, TaxLineItem } from '../types/tax'
import { clampNonNegative, computeCappedContribution, computeProgressiveTax, round2 } from './brackets'

// Canada 2025/2026 Federal Brackets (CAD)
const CA_FED_BRACKETS: TaxBracket[] = [
  { upTo: 57375, rate: 0.15 },
  { upTo: 114750, rate: 0.205 },
  { upTo: 177882, rate: 0.26 },
  { upTo: 253414, rate: 0.29 },
  { upTo: null, rate: 0.33 }
]

const ONTARIO_BRACKETS: TaxBracket[] = [
  { upTo: 52886, rate: 0.0505 },
  { upTo: 105775, rate: 0.0915 },
  { upTo: 150000, rate: 0.1116 },
  { upTo: 220000, rate: 0.1216 },
  { upTo: null, rate: 0.1316 }
]

const BC_BRACKETS: TaxBracket[] = [
  { upTo: 49279, rate: 0.0506 },
  { upTo: 98560, rate: 0.077 },
  { upTo: 113158, rate: 0.105 },
  { upTo: 137407, rate: 0.1229 },
  { upTo: 186306, rate: 0.147 },
  { upTo: 259829, rate: 0.168 },
  { upTo: null, rate: 0.205 }
]

export function calculateCanadaTax(input: TaxCalculationInput): TaxBreakdown {
  const gross = clampNonNegative(input.grossAnnualLocal)
  const lineItems: TaxLineItem[] = []
  const warnings: string[] = []

  // Federal Basic Personal Amount credit (~$16,129 @ 15%)
  const fedRaw = computeProgressiveTax(gross, CA_FED_BRACKETS)
  const fedCredit = round2(16129 * 0.15)
  const fedTax = round2(Math.max(0, fedRaw.tax - fedCredit))
  lineItems.push({ key: 'ca_federal', label: 'Federal Income Tax', amount: fedTax })

  // Provincial Tax
  let provTax = 0
  let provMarginal = 0
  if (input.jurisdictionId === 'ca-on') {
    const onRaw = computeProgressiveTax(gross, ONTARIO_BRACKETS)
    const onBase = Math.max(0, onRaw.tax - round2(12747 * 0.0505))
    // Ontario Surtax (20% over $5,710 + 36% over $7,307)
    const surtax1 = onBase > 5710 ? (onBase - 5710) * 0.20 : 0
    const surtax2 = onBase > 7307 ? (onBase - 7307) * 0.36 : 0
    const healthPremium = gross > 200000 ? 900 : gross > 72000 ? 750 : gross > 48000 ? 600 : gross > 36000 ? 450 : 0
    provTax = round2(onBase + surtax1 + surtax2 + healthPremium)
    provMarginal = onRaw.marginalRate * (onBase > 7307 ? 1.56 : onBase > 5710 ? 1.20 : 1)
    lineItems.push({ key: 'ca_on', label: 'Ontario Provincial Tax & Surtax', amount: provTax })
    warnings.push('Ontario applies a provincial surtax of up to 56% on provincial tax payable above CAD 7,307.')
  } else {
    const bcRaw = computeProgressiveTax(gross, BC_BRACKETS)
    provTax = round2(Math.max(0, bcRaw.tax - round2(12932 * 0.0506)))
    provMarginal = bcRaw.marginalRate
    lineItems.push({ key: 'ca_bc', label: 'British Columbia Provincial Tax', amount: provTax })
  }

  // CPP (5.95% $3,500–$71,300 + 4% CPP2 $71,300–$81,200) + EI (1.64% up to $65,700)
  const cpp1 = computeCappedContribution(gross, 0.0595, 71300, 3500)
  const cpp2 = computeCappedContribution(gross, 0.04, 81200, 71300)
  const ei = computeCappedContribution(gross, 0.0164, 65700)
  const socialSecurity = round2(cpp1 + cpp2 + ei)
  lineItems.push({ key: 'ca_cpp', label: 'Canada Pension Plan (CPP + CPP2)', amount: round2(cpp1 + cpp2) })
  lineItems.push({ key: 'ca_ei', label: 'Employment Insurance (EI)', amount: ei })

  const totalTax = round2(fedTax + provTax + socialSecurity)
  const netAnnual = round2(Math.max(0, gross - totalTax))

  return {
    jurisdictionId: input.jurisdictionId,
    currency: 'CAD',
    taxYear: 2026,
    grossAnnual: gross,
    incomeTax: fedTax,
    localOrStateTax: provTax,
    socialSecurity,
    totalTax,
    netAnnual,
    netMonthly: round2(netAnnual / 12),
    effectiveTaxRate: gross > 0 ? round2((totalTax / gross) * 10000) / 10000 : 0,
    marginalTaxRate: round2(fedRaw.marginalRate + provMarginal),
    lineItems,
    warnings,
    sourceName: 'Canada Revenue Agency (CRA) 2025/2026',
    sourceUrl: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/canadian-income-tax-rates-individuals-current-previous-years.html'
  }
}
