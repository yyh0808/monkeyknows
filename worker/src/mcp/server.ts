/**
 * Stateless Remote MCP Server (Streamable HTTP JSON-RPC 2.0) for CityNetPay.
 * Zero KV reads/writes — executes the bundled deterministic tax & purchasing power engine.
 */
import {
  CITIES,
  FX_RATES,
  buildCompareVisualUrl,
  compareCities,
  formatMoney,
  getCityBySlug
} from '../../../shared/engine/compare'
import { ROLES, getRoleBySlug, rankCitiesForRole, type SeniorityLevel } from '../../../shared/engine/roles'
import { COMPANIES, filterUsSponsors, getCompanyBySlug, simulateCompanyAcrossUsHubs, type SalaryBandKey } from '../../../shared/engine/companies'
import { compareCompanyOffers } from '../../../shared/engine/company-compare'
import { filterUkSponsors } from '../../../shared/engine/uk-sponsors'
import { calculateTax } from '../../../shared/tax/registry'
import type { FilingStatus } from '../../../shared/types/tax'
import type { HouseholdType, HousingType } from '../../../shared/types/compare'
import type { Env } from '../types'

interface JsonRpcRequest {
  jsonrpc?: string
  id?: string | number | null
  method?: string
  params?: Record<string, unknown>
}

const MCP_TOOLS = [
  {
    name: 'list_supported_cities',
    description:
      'List all 30 global cities supported by CityNetPay with their currency, tax jurisdiction, and cost-of-living index (NYC = 100).',
    inputSchema: {
      type: 'object',
      properties: {
        region: {
          type: 'string',
          enum: ['north-america', 'europe', 'middle-east', 'apac'],
          description: 'Optional region filter'
        }
      }
    }
  },
  {
    name: 'calculate_after_tax_salary',
    description:
      'Calculate exact deterministic 2026 net take-home pay, income tax, local/state tax, social security caps, and tax-trap warnings for a supported global city.',
    inputSchema: {
      type: 'object',
      required: ['city_slug', 'gross_annual'],
      properties: {
        city_slug: { type: 'string', description: 'City slug, e.g. san-francisco, tokyo, london, dubai, singapore, shanghai' },
        gross_annual: { type: 'number', description: 'Gross annual salary in the city local currency' },
        filing_status: { type: 'string', enum: ['single', 'married'], default: 'single' },
        expat_regime: { type: 'boolean', description: 'Enable applicable expat tax regime (e.g., NL 30% ruling, ES Beckham Law, SG EP 0% CPF)' }
      }
    }
  },
  {
    name: 'compare_city_offers',
    description:
      'Compare two city salaries after exact national/local taxes, social security, and housing/living costs. Returns monthly & 5-year USD savings difference, equivalent break-even salary, tax warnings, and a pre-filled interactive visualUrl.',
    inputSchema: {
      type: 'object',
      required: ['from_city', 'from_gross', 'to_city'],
      properties: {
        from_city: { type: 'string', description: 'Current city slug (e.g. san-francisco)' },
        from_gross: { type: 'number', description: 'Gross annual salary in from_city local currency' },
        to_city: { type: 'string', description: 'Target city slug (e.g. tokyo)' },
        to_gross: { type: 'number', description: 'Optional target offer gross annual salary in to_city local currency' },
        household: { type: 'string', enum: ['single', 'couple', 'family'], default: 'single' },
        housing: { type: 'string', enum: ['1br-center', '1br-suburb', '3br-family'], default: '1br-center' }
      }
    }
  },
  {
    name: 'find_equivalent_salary',
    description:
      'Deterministically calculate the exact gross annual salary required in a target city to match your current monthly USD disposable savings after taxes and living expenses.',
    inputSchema: {
      type: 'object',
      required: ['from_city', 'from_gross', 'to_city'],
      properties: {
        from_city: { type: 'string', description: 'Current city slug' },
        from_gross: { type: 'number', description: 'Current gross annual salary in local currency' },
        to_city: { type: 'string', description: 'Target city slug' },
        household: { type: 'string', enum: ['single', 'couple', 'family'], default: 'single' },
        housing: { type: 'string', enum: ['1br-center', '1br-suburb', '3br-family'], default: '1br-center' }
      }
    }
  },
  {
    name: 'get_role_salary_benchmark',
    description:
      'Retrieve 2026 P25/P50/P75/P90 salary benchmarks and real after-tax monthly USD net savings across 30 global cities for 20 major professions (e.g. software-engineer, ai-ml-engineer, product-manager, quantitative-researcher).',
    inputSchema: {
      type: 'object',
      required: ['role_slug'],
      properties: {
        role_slug: {
          type: 'string',
          description: 'Role slug such as software-engineer, ai-ml-engineer, product-manager, data-scientist, quantitative-researcher, investment-banker'
        },
        level: {
          type: 'string',
          enum: ['p25', 'p50', 'p75', 'p90'],
          default: 'p50'
        },
        city_slug: {
          type: 'string',
          description: 'Optional city slug filter to return a single city benchmark'
        }
      }
    }
  },
  {
    name: 'get_company_h1b_salary',
    description:
      'Retrieve official US DOL OFLC FY2024–FY2026 H-1B & PERM certified base salary data for Top 2,500 US employers (e.g. openai-opco, anthropic, stripe, databricks, google, meta-platforms, nvidia, apple, microsoft, amazon-com-services, goldman-sachs-and), optionally grade a candidate offer against official P25/Median/P75 bands, and simulate exact 2026 after-tax net savings across 8 US office hubs.',
    inputSchema: {
      type: 'object',
      required: ['company_query'],
      properties: {
        company_query: {
          type: 'string',
          description: 'Company slug or name keyword (e.g. openai, anthropic, stripe, databricks, google, nvidia, meta, apple, microsoft, amazon, goldman)'
        },
        band: {
          type: 'string',
          enum: ['p25', 'median', 'p75'],
          default: 'median'
        },
        offer_usd: {
          type: 'number',
          description: 'Optional annual base salary offer in USD to grade against official DOL P25 / Median / P75 bands'
        }
      }
    }
  },
  {
    name: 'compare_company_offers',
    description:
      'Compare two US employer job offers head-to-head across any of the Top 2,500 US DOL H-1B employers (e.g. OpenAI vs Anthropic, Google vs NVIDIA, Stripe vs Databricks), computing exact 2026 federal + state taxes, office-hub cost of living, 5-year net savings difference, DOL percentile leverage, and pre-filled Negotiation PDF Dossier link.',
    inputSchema: {
      type: 'object',
      required: ['company_a', 'company_b'],
      properties: {
        company_a: { type: 'string', description: 'First employer slug or keyword (e.g. openai, google, stripe)' },
        company_b: { type: 'string', description: 'Second employer slug or keyword (e.g. anthropic, nvidia, databricks)' },
        city_a: { type: 'string', description: 'Optional US office hub for company A (san-francisco, new-york, seattle, austin, miami, boston, chicago, los-angeles)' },
        city_b: { type: 'string', description: 'Optional US office hub for company B' },
        base_a_usd: { type: 'number', description: 'Optional annual base offer USD at company A (defaults to official DOL median)' },
        base_b_usd: { type: 'number', description: 'Optional annual base offer USD at company B (defaults to official DOL median)' },
        equity_a_usd: { type: 'number', description: 'Optional annual RSU/bonus USD at company A' },
        equity_b_usd: { type: 'number', description: 'Optional annual RSU/bonus USD at company B' }
      }
    }
  },
  {
    name: 'search_visa_sponsors',
    description:
      'Filter verified US H-1B/PERM employers (Top 5,000 scored from 150,001 US DOL records) or UK Skilled Worker visa sponsors (3,410 A-rated top hubs from 126,737 GOV.UK Home Office records) by state/city, minimum median salary, green-card PERM history, and Sponsor Score. Returns top 10 matches, total count, and full CSV export URL.',
    inputSchema: {
      type: 'object',
      properties: {
        dataset: { type: 'string', enum: ['us', 'uk'], default: 'us' },
        state: { type: 'string', description: 'US 2-letter state code (e.g. CA, WA, TX, NY)' },
        city: { type: 'string', description: 'UK city slug (e.g. london, manchester, edinburgh, cambridge, oxford)' },
        min_salary_usd: { type: 'number', description: 'US only: minimum DOL median base salary USD (e.g. 150000)' },
        perm_only: { type: 'boolean', description: 'US only: restrict to employers with certified Green Card PERM history' },
        min_score: { type: 'number', description: 'Minimum Sponsor Score (0-100)' },
        query: { type: 'string', description: 'Optional employer name or role keyword' }
      }
    }
  }
]

function rpcResult(id: string | number | null | undefined, result: unknown): Response {
  return Response.json({ jsonrpc: '2.0', id: id ?? null, result })
}

function rpcError(id: string | number | null | undefined, code: number, message: string): Response {
  return Response.json({ jsonrpc: '2.0', id: id ?? null, error: { code, message } })
}

function executeTool(name: string, args: Record<string, unknown>, siteUrl: string) {
  if (name === 'list_supported_cities') {
    const region = args.region ? String(args.region) : undefined
    const list = region ? CITIES.filter(c => c.region === region) : CITIES
    const payload = {
      fxDate: FX_RATES.updatedAt,
      total: list.length,
      cities: list.map(c => ({
        slug: c.slug,
        name: c.nameEn,
        country: c.countryCode,
        currency: c.currency,
        region: c.region,
        colIndexVsNyc: c.colIndexVsNyc
      }))
    }
    return {
      content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
      structuredContent: payload
    }
  }

  if (name === 'calculate_after_tax_salary') {
    const slug = String(args.city_slug || '').toLowerCase()
    const gross = Number(args.gross_annual)
    const city = getCityBySlug(slug)
    if (!city) throw new Error(`Unknown city_slug: ${slug}`)
    if (!Number.isFinite(gross) || gross < 0) throw new Error('gross_annual must be a non-negative number')

    const filingStatus = (args.filing_status === 'married' ? 'married' : 'single') as FilingStatus
    const expatTaxRegime = args.expat_regime !== undefined
      ? Boolean(args.expat_regime)
      : (city.jurisdictionId === 'sg')

    const tax = calculateTax({
      jurisdictionId: city.jurisdictionId,
      grossAnnualLocal: gross,
      filingStatus,
      expatTaxRegime
    })

    const payload = {
      city: city.nameEn,
      currency: city.currency,
      tax,
      visualUrl: `${siteUrl}/city/${city.slug}`
    }
    const summary = `${city.nameEn} (${formatMoney(gross, city.currency)} gross): Net ${formatMoney(tax.netAnnual, city.currency)}/yr (${formatMoney(tax.netMonthly, city.currency)}/mo), effective tax ${(tax.effectiveTaxRate * 100).toFixed(1)}%. Interactive breakdown: ${payload.visualUrl}`

    return {
      content: [{ type: 'text', text: `${summary}\n\n${JSON.stringify(payload, null, 2)}` }],
      structuredContent: payload
    }
  }

  if (name === 'compare_city_offers' || name === 'find_equivalent_salary') {
    const fromCity = String(args.from_city || '').toLowerCase()
    const toCity = String(args.to_city || '').toLowerCase()
    const fromGross = Number(args.from_gross)
    const toGross = args.to_gross !== undefined && args.to_gross !== null ? Number(args.to_gross) : null
    const household = (['single', 'couple', 'family'].includes(String(args.household))
      ? String(args.household)
      : 'single') as HouseholdType
    const housing = (['1br-center', '1br-suburb', '3br-family'].includes(String(args.housing))
      ? String(args.housing)
      : household === 'family' ? '3br-family' : '1br-center') as HousingType

    const res = compareCities({
      fromCitySlug: fromCity,
      toCitySlug: toCity,
      fromGrossAnnualLocal: fromGross,
      toGrossAnnualLocal: toGross,
      lifestyle: { household, housing }
    })

    const visualUrl = buildCompareVisualUrl(siteUrl, {
      fromCitySlug: fromCity,
      toCitySlug: toCity,
      fromGrossAnnualLocal: fromGross,
      toGrossAnnualLocal: name === 'find_equivalent_salary'
        ? res.equivalent.requiredGrossLocal
        : res.to.tax.grossAnnual,
      household,
      housing
    })
    const dossierUrl = `${siteUrl.replace(/\/$/, '')}/dossier/?from=${encodeURIComponent(fromCity)}&to=${encodeURIComponent(toCity)}&fromSalary=${Math.round(res.from.tax.grossAnnual)}&toSalary=${Math.round(res.to.tax.grossAnnual)}&household=${household}&housing=${housing}`

    if (name === 'find_equivalent_salary') {
      const payload = {
        fromCity: res.from.city.nameEn,
        fromGrossLocal: res.from.tax.grossAnnual,
        fromCurrency: res.from.city.currency,
        fromMonthlySavingsUsd: res.from.monthlySavingsUsd,
        toCity: res.to.city.nameEn,
        toCurrency: res.to.city.currency,
        equivalentGrossLocal: res.equivalent.requiredGrossLocal,
        equivalentGrossUsd: res.equivalent.requiredGrossUsd,
        warnings: [...res.from.tax.warnings, ...res.to.tax.warnings],
        visualUrl
      }
      const summary = `To match ${formatMoney(res.from.tax.grossAnnual, res.from.city.currency)} in ${res.from.city.nameEn} (monthly savings ${formatMoney(res.from.monthlySavingsUsd, 'USD')}), you need ${formatMoney(res.equivalent.requiredGrossLocal, res.to.city.currency)}/yr (${formatMoney(res.equivalent.requiredGrossUsd, 'USD')}) gross in ${res.to.city.nameEn}. Interactive chart: ${visualUrl}`
      return {
        content: [{ type: 'text', text: `${summary}\n\n${JSON.stringify(payload, null, 2)}` }],
        structuredContent: payload
      }
    }

    const payload = {
      winner: res.winner,
      verdict: res.verdictEn,
      monthlySavingsDiffUsd: res.monthlySavingsDiffUsd,
      fiveYearSavingsDiffUsd: res.fiveYearSavingsDiffUsd,
      equivalentGrossLocal: res.equivalent.requiredGrossLocal,
      equivalentCurrency: res.to.city.currency,
      from: {
        city: res.from.city.nameEn,
        grossLocal: res.from.tax.grossAnnual,
        currency: res.from.city.currency,
        effectiveTaxRate: res.from.tax.effectiveTaxRate,
        netMonthlyUsd: res.from.netMonthlyUsd,
        livingCostsUsd: res.from.expenses.totalMonthlyUsd,
        monthlySavingsUsd: res.from.monthlySavingsUsd
      },
      to: {
        city: res.to.city.nameEn,
        grossLocal: res.to.tax.grossAnnual,
        currency: res.to.city.currency,
        effectiveTaxRate: res.to.tax.effectiveTaxRate,
        netMonthlyUsd: res.to.netMonthlyUsd,
        livingCostsUsd: res.to.expenses.totalMonthlyUsd,
        monthlySavingsUsd: res.to.monthlySavingsUsd
      },
      warnings: [...res.from.tax.warnings, ...res.to.tax.warnings],
      visualUrl,
      dossierUrl,
      disclaimer: res.disclaimer
    }

    return {
      content: [{ type: 'text', text: `${res.verdictEn}\nInteractive chart & rent sliders: ${visualUrl}\nPrintable 4-section Negotiation PDF Dossier ($9.90): ${dossierUrl}\n\n${JSON.stringify(payload, null, 2)}` }],
      structuredContent: payload
    }
  }

  if (name === 'get_role_salary_benchmark') {
    const roleSlug = String(args.role_slug || 'software-engineer').toLowerCase()
    const level = (['p25', 'p50', 'p75', 'p90'].includes(String(args.level)) ? String(args.level) : 'p50') as SeniorityLevel
    const cityFilter = args.city_slug ? String(args.city_slug).toLowerCase() : null
    const role = getRoleBySlug(roleSlug)
    if (!role) {
      throw new Error(`Unknown role_slug: ${roleSlug}. Available: ${ROLES.map(r => r.slug).join(', ')}`)
    }
    const ranked = rankCitiesForRole(role.slug, level)
    const filtered = cityFilter ? ranked.filter(r => r.city.slug === cityFilter) : ranked.slice(0, 10)
    const visualUrl = `${siteUrl.replace(/\/$/, '')}/role/${role.slug}/`
    const payload = {
      role: role.names.en,
      roleSlug: role.slug,
      level,
      source: role.source,
      visualUrl,
      rankings: filtered.map(r => ({
        rank: r.rank,
        city: r.city.nameEn,
        citySlug: r.city.slug,
        currency: r.city.currency,
        grossLocal: r.grossLocal,
        grossUsd: r.grossUsd,
        effectiveTaxRate: r.effectiveTaxRate,
        netMonthlyUsd: r.netMonthlyUsd,
        livingMonthlyUsd: r.livingMonthlyUsd,
        monthlySavingsUsd: r.monthlySavingsUsd,
        fiveYearSavingsUsd: r.fiveYearSavingsUsd
      }))
    }
    const top = filtered[0]
    const summary = top
      ? `2026 ${role.names.en} (${level.toUpperCase()}) top savings hub: ${top.city.nameEn} (${formatMoney(top.grossLocal, top.city.currency)} gross, ${(top.effectiveTaxRate * 100).toFixed(1)}% tax, ${formatMoney(top.monthlySavingsUsd, 'USD')}/mo net savings). Full 30-city table: ${visualUrl}`
      : `No city matched filter ${cityFilter}. Full 30-city table: ${visualUrl}`

    return {
      content: [{ type: 'text', text: `${summary}\n\n${JSON.stringify(payload, null, 2)}` }],
      structuredContent: payload
    }
  }

  if (name === 'get_company_h1b_salary') {
    const q = String(args.company_query || '').trim().toLowerCase()
    const band = (['p25', 'median', 'p75'].includes(String(args.band)) ? String(args.band) : 'median') as SalaryBandKey
    const offerUsd = typeof args.offer_usd === 'number' && Number.isFinite(args.offer_usd) && args.offer_usd > 0
      ? Math.round(args.offer_usd)
      : undefined
    const company = getCompanyBySlug(q) || COMPANIES.find(c => c.slug.includes(q) || c.name.toLowerCase().includes(q))
    if (!company) {
      throw new Error(`No matching company found for "${q}" across 2,500 US DOL employers. Try openai, anthropic, stripe, databricks, google, nvidia, meta-platforms, apple, microsoft, amazon-com-services.`)
    }
    const hubs = simulateCompanyAcrossUsHubs(company, offerUsd ?? band)
    const visualUrl = `${siteUrl.replace(/\/$/, '')}/company/${company.slug}/`
    const targetOffer = offerUsd ?? company.medianUsd
    const counterTarget = Math.max(targetOffer, company.p75Usd)
    const dossierUrl = `${siteUrl.replace(/\/$/, '')}/dossier/?from=san-francisco&fromSalary=${targetOffer}&to=austin&toSalary=${counterTarget}`

    let offerGrade: {
      offerUsd: number
      tier: string
      deltaVsMedianUsd: number
      deltaVsP75Usd: number
      fiveYearGapToP75Usd: number
    } | undefined

    if (offerUsd) {
      const tier = offerUsd >= company.p75Usd
        ? 'Strong (At or Above Official DOL P75)'
        : offerUsd >= company.medianUsd
          ? 'Market-Competitive (Between DOL Median & P75)'
          : offerUsd >= company.p25Usd
            ? 'Below Median (Between DOL P25 & Median — Room to Counter)'
            : 'Underpaid Alert (Below Official DOL P25)'
      offerGrade = {
        offerUsd,
        tier,
        deltaVsMedianUsd: offerUsd - company.medianUsd,
        deltaVsP75Usd: offerUsd - company.p75Usd,
        fiveYearGapToP75Usd: Math.max(0, company.p75Usd - offerUsd) * 5
      }
    }

    const payload = {
      company: company.name,
      slug: company.slug,
      lcaCertifiedFy24To26: company.lcaTotal,
      permCertified: company.permTotal,
      topRole: company.topRole,
      p25BaseUsd: company.p25Usd,
      medianBaseUsd: company.medianUsd,
      p75BaseUsd: company.p75Usd,
      offerGrade,
      note: 'Base salary only from official US DOL OFLC LCA filings; excludes RSU equity & bonuses.',
      visualUrl,
      dossierUrl,
      usHubs: hubs.map(h => ({
        city: h.city.nameEn,
        effectiveTaxRate: h.effectiveTaxRate,
        stateTaxUsd: h.stateTaxUsd,
        netMonthlyUsd: h.netMonthlyUsd,
        monthlySavingsUsd: h.monthlySavingsUsd,
        deltaVsHq5yUsd: h.deltaVsHq5yUsd
      }))
    }
    const top = hubs[0]!
    const gradeLine = offerGrade
      ? `\nOffer Grade for ${formatMoney(offerGrade.offerUsd, 'USD')}: ${offerGrade.tier} (5-yr gap to P75: ${formatMoney(offerGrade.fiveYearGapToP75Usd, 'USD')}).`
      : ''
    const summary = `${company.name} (${company.lcaTotal.toLocaleString('en-US')} DOL LCA filings, top role: ${company.topRole}): Median base ${formatMoney(company.medianUsd, 'USD')} (P25 ${formatMoney(company.p25Usd, 'USD')} – P75 ${formatMoney(company.p75Usd, 'USD')}).${gradeLine}\nBest net-savings US hub: ${top.city.nameEn} (${formatMoney(top.monthlySavingsUsd, 'USD')}/mo).\nInteractive Offer Grader & 8-hub matrix: ${visualUrl}\nPrintable Counter-Offer & Relocation PDF Dossier ($9.90): ${dossierUrl}`
    return {
      content: [{ type: 'text', text: `${summary}\n\n${JSON.stringify(payload, null, 2)}` }],
      structuredContent: payload
    }
  }

  if (name === 'compare_company_offers') {
    const parseOptNum = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined)
    const res = compareCompanyOffers(
      {
        companyQuery: String(args.company_a || ''),
        citySlug: args.city_a ? String(args.city_a).toLowerCase() : undefined,
        baseUsd: parseOptNum(args.base_a_usd),
        equityBonusUsd: parseOptNum(args.equity_a_usd)
      },
      {
        companyQuery: String(args.company_b || ''),
        citySlug: args.city_b ? String(args.city_b).toLowerCase() : undefined,
        baseUsd: parseOptNum(args.base_b_usd),
        equityBonusUsd: parseOptNum(args.equity_b_usd)
      },
      siteUrl
    )
    const summary = `${res.verdictEn}\n- ${res.sideA.company.name} (${res.sideA.city.nameEn}): ${formatMoney(res.sideA.totalCompUsd, 'USD')} total -> ${formatMoney(res.sideA.monthlySavingsUsd, 'USD')}/mo net savings [${res.sideA.dolBandLabel}]\n- ${res.sideB.company.name} (${res.sideB.city.nameEn}): ${formatMoney(res.sideB.totalCompUsd, 'USD')} total -> ${formatMoney(res.sideB.monthlySavingsUsd, 'USD')}/mo net savings [${res.sideB.dolBandLabel}]\nInteractive Head-to-Head Offer PK: ${res.visualUrl}\nPrintable Counter-Offer PDF Dossier ($9.90): ${res.dossierUrl}`
    return {
      content: [{ type: 'text', text: `${summary}\n\n${JSON.stringify(res, null, 2)}` }],
      structuredContent: res
    }
  }

  if (name === 'search_visa_sponsors') {
    const dataset = String(args.dataset || 'us').toLowerCase() === 'uk' ? 'uk' : 'us'
    const base = siteUrl.replace(/\/$/, '')
    const q = String(args.query || '').trim()
    const minScore = Number(args.min_score || 0) || 0

    if (dataset === 'uk') {
      const city = String(args.city || 'all').toLowerCase()
      const matches = filterUkSponsors({ citySlug: city, minScore, q })
      const exportUrl = `${base}/sponsors/?dataset=uk${city !== 'all' ? `&city=${encodeURIComponent(city)}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`
      const payload = {
        dataset: 'uk',
        warehouseTotal: 126737,
        totalMatched: matches.length,
        topMatches: matches.slice(0, 10),
        exportUrl
      }
      const summary = `Found ${matches.length.toLocaleString('en-US')} A-rated UK Skilled Worker sponsors (from 126,737 GOV.UK Home Office records). Export full Excel-ready CSV lead list ($19.90): ${exportUrl}`
      return {
        content: [{ type: 'text', text: `${summary}\n\n${JSON.stringify(payload, null, 2)}` }],
        structuredContent: payload
      }
    }

    const state = String(args.state || 'ALL').toUpperCase()
    const minSalary = Number(args.min_salary_usd || 0) || 0
    const permOnly = Boolean(args.perm_only)
    const matches = filterUsSponsors({ state, minSalary, permOnly, minScore, q })
    const exportUrl = `${base}/sponsors/?dataset=us${state !== 'ALL' ? `&state=${encodeURIComponent(state)}` : ''}${minSalary > 0 ? `&minSalary=${minSalary}` : ''}${permOnly ? '&permOnly=1' : ''}`
    const payload = {
      dataset: 'us',
      warehouseTotal: 150001,
      totalMatched: matches.length,
      topMatches: matches.slice(0, 10).map(c => ({
        name: c.name,
        slug: c.slug,
        sponsorScore: c.sponsorScore,
        topState: c.topState,
        lcaTotal: c.lcaTotal,
        permTotal: c.permTotal,
        medianUsd: c.medianUsd,
        url: `${base}/company/${c.slug}/`
      })),
      exportUrl
    }
    const summary = `Found ${matches.length.toLocaleString('en-US')} US H-1B/PERM employers matching your criteria (scored from 150,001 US DOL records). Export full Excel-ready CSV lead list ($19.90): ${exportUrl}`
    return {
      content: [{ type: 'text', text: `${summary}\n\n${JSON.stringify(payload, null, 2)}` }],
      structuredContent: payload
    }
  }

  throw new Error(`Unknown tool: ${name}`)
}

export async function handleMcpRequest(request: Request, env: Env): Promise<Response> {
  if (request.method === 'GET') {
    return Response.json({
      name: 'citynetpay-mcp',
      version: '2.3.0',
      protocol: 'Model Context Protocol (Streamable HTTP JSON-RPC 2.0)',
      endpoint: '/mcp',
      tools: MCP_TOOLS.map(t => t.name),
      docs: `${env.SITE_URL || 'https://citynetpay.com'}/llms.txt`
    })
  }

  let body: JsonRpcRequest
  try {
    body = await request.json() as JsonRpcRequest
  } catch {
    return rpcError(null, -32700, 'Parse error: invalid JSON')
  }

  const { id, method, params } = body
  const siteUrl = env.SITE_URL || 'https://citynetpay.com'

  if (method === 'initialize') {
    return rpcResult(id, {
      protocolVersion: '2025-03-26',
      serverInfo: {
        name: 'citynetpay-mcp',
        version: '2.1.0'
      },
      capabilities: {
        tools: {}
      }
    })
  }

  if (method === 'notifications/initialized') {
    return new Response(null, { status: 202 })
  }

  if (method === 'ping') {
    return rpcResult(id, {})
  }

  if (method === 'tools/list') {
    return rpcResult(id, { tools: MCP_TOOLS })
  }

  if (method === 'tools/call') {
    const toolName = String(params?.name || '')
    const toolArgs = (params?.arguments && typeof params.arguments === 'object'
      ? params.arguments
      : {}) as Record<string, unknown>

    try {
      const output = executeTool(toolName, toolArgs, siteUrl)
      return rpcResult(id, output)
    } catch (err: any) {
      return rpcResult(id, {
        isError: true,
        content: [{ type: 'text', text: err?.message || 'Tool execution failed' }]
      })
    }
  }

  return rpcError(id, -32601, `Method not found: ${method}`)
}
