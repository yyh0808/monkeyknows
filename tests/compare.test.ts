import { describe, it, expect } from 'vitest'
import {
  CITIES,
  CITY_PAIRS,
  compareCities,
  parseCityPairSlug,
  buildCompareVisualUrl
} from '#shared/engine/compare'
import {
  SUPPORTED_LOCALES,
  buildLocalizedPairFaqs,
  buildLocalizedVerdict,
  getCityName,
  getSalaryTierAmounts
} from '#shared/i18n/catalog'
import { RELOCATION_GUIDES } from '#shared/data/guides'
import { ROLES, getFxVolatilityMetric, rankCitiesForRole } from '#shared/engine/roles'
import { COMPANIES, filterUsSponsors, getCompanyBySlug, serializeUsSponsorsCsv, simulateCompanyAcrossUsHubs } from '#shared/engine/companies'
import { MARQUEE_COMPANY_PAIRS, compareCompanyOffers, parseCompanyPairSlug } from '#shared/engine/company-compare'
import { US_OCCUPATIONS, rankStatesForOccupation } from '#shared/engine/us-occupations'
import { UK_SPONSORS, UK_SPONSOR_CITIES, filterUkSponsors, serializeUkSponsorsCsv } from '#shared/engine/uk-sponsors'

describe('CityNetPay Dual-City Purchasing Power Engine', () => {
  it('contains 30 verified global cities and 100 P0 city pairs', () => {
    expect(CITIES.length).toBe(30)
    expect(CITY_PAIRS.length).toBe(100)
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

  it('produces localized city names, verdicts, FAQs, and 5 salary tiers across all 7 active locales', () => {
    expect(SUPPORTED_LOCALES).toEqual(['en', 'ja', 'de', 'fr', 'es', 'ko', 'zh'])
    const res = compareCities({
      fromCitySlug: 'san-francisco',
      toCitySlug: 'tokyo',
      fromGrossAnnualLocal: 165000
    })

    for (const locale of SUPPORTED_LOCALES) {
      for (const city of CITIES) {
        expect(getCityName(city, locale).length).toBeGreaterThan(0)
      }
      const verdict = buildLocalizedVerdict(res, locale)
      expect(verdict.length).toBeGreaterThan(25)

      const faqs = buildLocalizedPairFaqs(res.from, res.to, res.equivalent, locale)
      expect(faqs.length).toBe(4)
      for (const faq of faqs) {
        expect(faq.q.length).toBeGreaterThan(8)
        expect(faq.a.length).toBeGreaterThan(20)
      }
    }

    expect(getCityName(res.to.city, 'ja')).toBe('東京')
    expect(getCityName(res.to.city, 'de')).toBe('Tokio')
    expect(getCityName(res.to.city, 'ko')).toBe('도쿄')

    for (const city of CITIES) {
      const tiers = getSalaryTierAmounts(city.defaultReferenceSalaryLocal)
      expect(tiers.length).toBe(5)
      expect(tiers[0]).toBeLessThan(tiers[4])
    }
  })

  it('all 10 editorial relocation guides compute live tables and cover all 7 locales', () => {
    expect(RELOCATION_GUIDES.length).toBe(10)
    for (const guide of RELOCATION_GUIDES) {
      for (const locale of SUPPORTED_LOCALES) {
        expect(guide.titles[locale].length).toBeGreaterThan(15)
        expect(guide.executiveSummary[locale].length).toBeGreaterThan(30)
      }
      const tables = guide.sections.filter(s => s.table).map(s => s.table!)
      expect(tables.length).toBeGreaterThanOrEqual(1)
      for (const t of tables) {
        expect(t.rows.length).toBeGreaterThanOrEqual(5)
      }
    }
  })

  it('20 job roles x 30 cities (600 benchmarks) and 52-week ECB FX volatility metrics load cleanly', () => {
    expect(ROLES.length).toBe(20)
    const aiRankings = rankCitiesForRole('ai-ml-engineer', 'p50')
    expect(aiRankings.length).toBe(30)
    expect(aiRankings[0]!.monthlySavingsUsd).toBeGreaterThan(aiRankings[29]!.monthlySavingsUsd)

    const jpy = getFxVolatilityMetric('JPY')
    expect(jpy).toBeDefined()
    expect(jpy!.tradingDays).toBeGreaterThan(200)
    expect(jpy!.high52w).toBeGreaterThanOrEqual(jpy!.low52w)

    expect(COMPANIES.length).toBe(5000)
    const google = getCompanyBySlug('google')
    expect(google).toBeDefined()
    expect(google!.sponsorScore).toBeGreaterThanOrEqual(85)
    const openai = getCompanyBySlug('openai-opco')
    expect(openai).toBeDefined()
    const anthropic = getCompanyBySlug('anthropic')
    expect(anthropic).toBeDefined()
    const hubs = simulateCompanyAcrossUsHubs(google!, 'median')
    expect(hubs.length).toBe(8)
    expect(hubs[0]!.monthlySavingsUsd).toBeGreaterThan(hubs[7]!.monthlySavingsUsd)

    const highPayPerm = filterUsSponsors({ minSalary: 180000, permOnly: true, minScore: 75 })
    expect(highPayPerm.length).toBeGreaterThan(20)
    expect(serializeUsSponsorsCsv(highPayPerm.slice(0, 5))).toContain('Sponsor Score (0-100)')

    expect(UK_SPONSOR_CITIES.length).toBe(15)
    expect(UK_SPONSORS.length).toBeGreaterThan(3000)
    const londonUk = filterUkSponsors({ citySlug: 'london' })
    expect(londonUk.length).toBeGreaterThan(500)
    expect(serializeUkSponsorsCsv(londonUk.slice(0, 5))).toContain('Organisation Name')
  })

  it('40 marquee Company-vs-Company Offer PK pairs and 25 US DOL occupations-by-state compute cleanly', () => {
    expect(MARQUEE_COMPANY_PAIRS.length).toBe(40)
    for (const pair of MARQUEE_COMPANY_PAIRS) {
      const parsed = parseCompanyPairSlug(`${pair.a}-vs-${pair.b}`)
      expect(parsed, `Missing marquee pair ${pair.a}-vs-${pair.b}`).not.toBeNull()
    }
    const pk = compareCompanyOffers(
      { companyQuery: 'openai-opco', citySlug: 'san-francisco', baseUsd: 255000 },
      { companyQuery: 'anthropic', citySlug: 'austin', baseUsd: 260000 }
    )
    expect(pk.winner).toBe('b')
    expect(pk.fiveYearSavingsDiffUsd).toBeGreaterThan(100000)
    expect(pk.dossierUrl).toContain('https://citynetpay.com/dossier/')

    expect(US_OCCUPATIONS.length).toBe(100)
    for (const occ of US_OCCUPATIONS) {
      const states = rankStatesForOccupation(occ, 'realPurchasingPower')
      expect(states.length).toBeGreaterThanOrEqual(10)
      expect(states[0]!.realPurchasingPowerUsd).toBeGreaterThanOrEqual(states[states.length - 1]!.realPurchasingPowerUsd)
    }
  })
})
