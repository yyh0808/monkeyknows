import { describe, it, expect } from 'vitest'
import { calculateTax } from '#shared/tax/registry'
import type { TaxJurisdictionId } from '#shared/types/tax'

describe('Deterministic 25-Jurisdiction Tax Engine', () => {
  const allJurisdictions: TaxJurisdictionId[] = [
    'us-ca', 'us-ny-nyc', 'us-wa', 'us-tx', 'us-fl', 'us-ma', 'us-il',
    'ca-on', 'ca-bc',
    'uk', 'de', 'nl', 'ch-zh', 'es-md', 'es-ct', 'fr', 'ie', 'pt',
    'ae', 'sg', 'jp', 'kr', 'au', 'cn', 'hk'
  ]

  it('handles zero income cleanly across all 25 jurisdiction codes', () => {
    for (const id of allJurisdictions) {
      const res = calculateTax({ jurisdictionId: id, grossAnnualLocal: 0 })
      expect(res.totalTax).toBe(0)
      expect(res.netAnnual).toBe(0)
      expect(res.effectiveTaxRate).toBe(0)
    }
  })

  it('guarantees monotonic net income (net increases as gross increases) across low/mid/high tiers', () => {
    const samples: Record<TaxJurisdictionId, [number, number, number]> = {
      'us-ca': [60000, 150000, 400000],
      'us-ny-nyc': [60000, 150000, 400000],
      'us-wa': [60000, 150000, 400000],
      'us-tx': [60000, 150000, 400000],
      'us-fl': [60000, 150000, 400000],
      'us-ma': [60000, 150000, 400000],
      'us-il': [60000, 150000, 400000],
      'ca-on': [60000, 130000, 300000],
      'ca-bc': [60000, 130000, 300000],
      uk: [40000, 110000, 220000],
      de: [50000, 90000, 200000],
      nl: [50000, 90000, 200000],
      'ch-zh': [80000, 150000, 300000],
      'es-md': [40000, 80000, 200000],
      'es-ct': [40000, 80000, 200000],
      fr: [45000, 85000, 200000],
      ie: [45000, 95000, 200000],
      pt: [35000, 75000, 180000],
      ae: [180000, 360000, 900000],
      sg: [60000, 140000, 350000],
      jp: [5000000, 12000000, 30000000],
      kr: [50000000, 100000000, 250000000],
      au: [70000, 140000, 280000],
      cn: [200000, 500000, 1200000],
      hk: [360000, 800000, 3000000]
    }

    for (const [id, [low, mid, high]] of Object.entries(samples) as Array<[TaxJurisdictionId, [number, number, number]]>) {
      const rLow = calculateTax({ jurisdictionId: id, grossAnnualLocal: low })
      const rMid = calculateTax({ jurisdictionId: id, grossAnnualLocal: mid })
      const rHigh = calculateTax({ jurisdictionId: id, grossAnnualLocal: high })

      expect(rLow.netAnnual).toBeLessThan(rMid.netAnnual)
      expect(rMid.netAnnual).toBeLessThan(rHigh.netAnnual)
      expect(rHigh.effectiveTaxRate).toBeGreaterThanOrEqual(rLow.effectiveTaxRate)
      expect(rHigh.effectiveTaxRate).toBeLessThan(0.65)
    }
  })

  it('US: Texas and Washington have strictly higher take-home than California and NYC at $160k', () => {
    const ca = calculateTax({ jurisdictionId: 'us-ca', grossAnnualLocal: 160000 })
    const nyc = calculateTax({ jurisdictionId: 'us-ny-nyc', grossAnnualLocal: 160000 })
    const wa = calculateTax({ jurisdictionId: 'us-wa', grossAnnualLocal: 160000 })
    const tx = calculateTax({ jurisdictionId: 'us-tx', grossAnnualLocal: 160000 })

    expect(tx.localOrStateTax).toBe(0)
    expect(wa.localOrStateTax).toBe(0)
    expect(tx.netAnnual).toBeGreaterThan(ca.netAnnual + 10000)
    expect(tx.netAnnual).toBeGreaterThan(nyc.netAnnual + 10000)
    expect(wa.netAnnual).toBeGreaterThan(ca.netAnnual + 8000)
  })

  it('UK: triggers the £100k–£125,140 Personal Allowance taper trap warning and 62% marginal rate', () => {
    const res = calculateTax({ jurisdictionId: 'uk', grossAnnualLocal: 115000 })
    expect(res.marginalTaxRate).toBeCloseTo(0.62, 2)
    expect(res.warnings.some(w => w.includes('£100,000'))).toBe(true)
    expect(res.effectiveTaxRate).toBeGreaterThan(0.30)
    expect(res.effectiveTaxRate).toBeLessThan(0.42)
  })

  it('Netherlands: 30% Ruling significantly reduces total tax at €90,000', () => {
    const std = calculateTax({ jurisdictionId: 'nl', grossAnnualLocal: 90000, expatTaxRegime: false })
    const ruling = calculateTax({ jurisdictionId: 'nl', grossAnnualLocal: 90000, expatTaxRegime: true })
    expect(ruling.netAnnual - std.netAnnual).toBeGreaterThan(9000)
  })

  it('Spain: Beckham Law saves substantial tax at €120,000 and Madrid beats Catalonia under standard IRPF', () => {
    const madridStd = calculateTax({ jurisdictionId: 'es-md', grossAnnualLocal: 120000, expatTaxRegime: false })
    const catStd = calculateTax({ jurisdictionId: 'es-ct', grossAnnualLocal: 120000, expatTaxRegime: false })
    const beckham = calculateTax({ jurisdictionId: 'es-ct', grossAnnualLocal: 120000, expatTaxRegime: true })
    expect(madridStd.netAnnual).toBeGreaterThan(catStd.netAnnual)
    expect(beckham.netAnnual).toBeGreaterThan(catStd.netAnnual + 8000)
  })

  it('Dubai (UAE): applies exact 0% personal income tax', () => {
    const res = calculateTax({ jurisdictionId: 'ae', grossAnnualLocal: 400000 })
    expect(res.totalTax).toBe(0)
    expect(res.netAnnual).toBe(400000)
    expect(res.effectiveTaxRate).toBe(0)
  })

  it('Singapore: EP expats pay 0% CPF and low effective tax (~8–12% at SGD 140k)', () => {
    const expat = calculateTax({ jurisdictionId: 'sg', grossAnnualLocal: 140000, expatTaxRegime: true })
    const citizen = calculateTax({ jurisdictionId: 'sg', grossAnnualLocal: 140000, expatTaxRegime: false })
    expect(expat.socialSecurity).toBe(0)
    expect(expat.effectiveTaxRate).toBeGreaterThan(0.06)
    expect(expat.effectiveTaxRate).toBeLessThan(0.12)
    expect(citizen.socialSecurity).toBeGreaterThan(15000)
  })

  it('Japan: includes 10% resident tax and emits Year-2 resident tax lag warning', () => {
    const res = calculateTax({ jurisdictionId: 'jp', grossAnnualLocal: 12000000 })
    expect(res.localOrStateTax).toBeGreaterThan(700000)
    expect(res.warnings.some(w => w.includes('Resident Tax'))).toBe(true)
    expect(res.effectiveTaxRate).toBeGreaterThan(0.24)
    expect(res.effectiveTaxRate).toBeLessThan(0.36)
  })

  it('Hong Kong: triggers 15% standard rate cap at high income (HKD 3,000,000)', () => {
    const res = calculateTax({ jurisdictionId: 'hk', grossAnnualLocal: 3000000 })
    expect(res.socialSecurity).toBe(18000)
    expect(res.effectiveTaxRate).toBeLessThan(0.16)
    expect(res.warnings.some(w => w.includes('15% Standard Rate Cap'))).toBe(true)
  })

  it('US (FL/MA/IL): Florida has 0% state tax and beats Massachusetts & Illinois at $160k', () => {
    const fl = calculateTax({ jurisdictionId: 'us-fl', grossAnnualLocal: 160000 })
    const ma = calculateTax({ jurisdictionId: 'us-ma', grossAnnualLocal: 160000 })
    const il = calculateTax({ jurisdictionId: 'us-il', grossAnnualLocal: 160000 })

    expect(fl.localOrStateTax).toBe(0)
    expect(ma.localOrStateTax).toBeGreaterThan(7000)
    expect(il.localOrStateTax).toBeGreaterThan(7000)
    expect(fl.netAnnual).toBeGreaterThan(ma.netAnnual + 7000)
    expect(fl.netAnnual).toBeGreaterThan(il.netAnnual + 7000)
  })

  it('France: deducts social contributions & CSG/CRDS and applies quotient familial for married filers', () => {
    const single = calculateTax({ jurisdictionId: 'fr', grossAnnualLocal: 90000, filingStatus: 'single' })
    const married = calculateTax({ jurisdictionId: 'fr', grossAnnualLocal: 90000, filingStatus: 'married' })

    expect(single.socialSecurity).toBeGreaterThan(15000)
    expect(single.effectiveTaxRate).toBeGreaterThan(0.32)
    expect(single.effectiveTaxRate).toBeLessThan(0.45)
    expect(married.netAnnual).toBeGreaterThan(single.netAnnual + 3000)
  })

  it('Ireland: reaches 52.1% combined marginal tax rate above €70,044 (IT + USC + PRSI)', () => {
    const res = calculateTax({ jurisdictionId: 'ie', grossAnnualLocal: 95000 })
    expect(res.marginalTaxRate).toBeCloseTo(0.521, 3)
    expect(res.socialSecurity).toBeGreaterThan(6000)
    expect(res.effectiveTaxRate).toBeGreaterThan(0.32)
    expect(res.effectiveTaxRate).toBeLessThan(0.44)
  })

  it('Portugal: IFICI (NHR 2.0) 20% flat expat regime significantly outperforms standard IRS at €90,000', () => {
    const std = calculateTax({ jurisdictionId: 'pt', grossAnnualLocal: 90000, expatTaxRegime: false })
    const ifici = calculateTax({ jurisdictionId: 'pt', grossAnnualLocal: 90000, expatTaxRegime: true })

    expect(ifici.marginalTaxRate).toBeCloseTo(0.31, 2)
    expect(ifici.netAnnual).toBeGreaterThan(std.netAnnual + 6000)
  })
})
