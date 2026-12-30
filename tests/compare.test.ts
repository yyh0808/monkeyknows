import { describe, it, expect } from 'vitest'
import {
  CITIES,
  CITY_PAIRS,
  compareCities,
  parseCityPairSlug,
  buildCompareVisualUrl
} from '#shared/engine/compare'

describe('CityNetPay Dual-City Purchasing Power Engine', () => {
  it('contains 24 verified global cities and 60 P0 city pairs', () => {
    expect(CITIES.length).toBe(24)
    expect(CITY_PAIRS.length).toBe(60)
  })

  it('every P0 city pair resolves to two distinct valid cities and produces finite results', () => {
    for (const pair of CITY_PAIRS) {
      const parsed = parseCityPairSlug(`${pair.from}-vs-${pair.to}`)
      expect(parsed).not.toBeNull()
      expect(parsed!.from.slug).not.toBe(parsed!.to.slug)

      const res = compareCities({
        fromCitySlug: pair.from,
        toCitySlug: pair.to,
        fromGrossAnnualLocal: parsed!.from.defaultReferenceSalaryLocal
      })

      expect(Number.isFinite(res.from.monthlySavingsUsd)).toBe(true)
      expect(Number.isFinite(res.to.monthlySavingsUsd)).toBe(true)
      expect(Number.isFinite(res.equivalent.requiredGrossLocal)).toBe(true)
      expect(res.equivalent.requiredGrossLocal).toBeGreaterThan(0)
      expect(res.verdictEn.length).toBeGreaterThan(30)
      expect(res.verdictZh.length).toBeGreaterThan(20)
    }
  })

  it('binary search equivalent salary accurately reproduces matching monthly USD savings', () => {
    const res = compareCities({
      fromCitySlug: 'san-francisco',
      toCitySlug: 'tokyo',
      fromGrossAnnualLocal: 165000
    })

    // Plug the computed equivalent salary back in as the Tokyo offer
    const verified = compareCities({
      fromCitySlug: 'san-francisco',
      toCitySlug: 'tokyo',
      fromGrossAnnualLocal: 165000,
      toGrossAnnualLocal: res.equivalent.requiredGrossLocal
    })

    expect(Math.abs(verified.monthlySavingsDiffUsd)).toBeLessThan(15)
    expect(verified.winner).toBe('tie')
  })

  it('London £100k vs Dubai equivalent: Dubai requires significantly lower gross USD due to 0% tax', () => {
    const res = compareCities({
      fromCitySlug: 'london',
      toCitySlug: 'dubai',
      fromGrossAnnualLocal: 100000
    })
    // £100k is ~$126.5k USD; Dubai 0% tax should require much less gross USD to match savings
    expect(res.equivalent.requiredGrossUsd).toBeLessThan(115000)
    expect(res.to.tax.effectiveTaxRate).toBe(0)
  })

  it('custom rent slider overrides default city benchmark rent accurately', () => {
    const base = compareCities({
      fromCitySlug: 'shanghai',
      toCitySlug: 'singapore',
      fromGrossAnnualLocal: 450000,
      toGrossAnnualLocal: 130000
    })

    const custom = compareCities({
      fromCitySlug: 'shanghai',
      toCitySlug: 'singapore',
      fromGrossAnnualLocal: 450000,
      toGrossAnnualLocal: 130000,
      lifestyle: { customRentToLocal: 1800 }
    })

    expect(custom.to.expenses.rent).toBe(1800)
    expect(custom.to.monthlySavingsUsd).toBeGreaterThan(base.to.monthlySavingsUsd + 1000)
  })

  it('generates clean visualUrl backlinks for AI Agents', () => {
    const url = buildCompareVisualUrl('https://citynetpay.com/', {
      fromCitySlug: 'san-francisco',
      toCitySlug: 'tokyo',
      fromGrossAnnualLocal: 160000,
      toGrossAnnualLocal: 12000000,
      household: 'family',
      housing: '3br-family'
    })
    expect(url).toBe(
      'https://citynetpay.com/compare/san-francisco-vs-tokyo?fromSalary=160000&toSalary=12000000&household=family&housing=3br-family'
    )
  })
})
