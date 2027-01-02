import {
  CITIES,
  CITY_PAIRS,
  FX_RATES,
  TAX_DISCLAIMER,
  buildCompareVisualUrl,
  compareCities,
  getCityBySlug
} from '../../../shared/engine/compare'
import { ROLES, getRoleBySlug, rankCitiesForRole, type SeniorityLevel } from '../../../shared/engine/roles'
import {
  COMPANIES,
  COMPANY_DATASET_META,
  filterUsSponsors,
  getCompanyBySlug,
  simulateCompanyAcrossUsHubs,
  type SalaryBandKey
} from '../../../shared/engine/companies'
import { compareCompanyOffers } from '../../../shared/engine/company-compare'
import {
  UK_SPONSORS_META,
  UK_SPONSOR_CITIES,
  filterUkSponsors
} from '../../../shared/engine/uk-sponsors'
import { calculateTax } from '../../../shared/tax/registry'
import type { FilingStatus } from '../../../shared/types/tax'
import type { HouseholdType, HousingType } from '../../../shared/types/compare'
import type { Env } from '../types'

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=3600, s-maxage=86400'
}

export function handleListCities(request: Request, env: Env): Response {
  const url = new URL(request.url)
  const region = url.searchParams.get('region')
  const filtered = region ? CITIES.filter(c => c.region === region) : CITIES
  const siteUrl = env.SITE_URL || 'https://citynetpay.com'

  return Response.json(
    {
      service: 'CityNetPay',
      siteUrl,
      fxDate: FX_RATES.updatedAt,
      total: filtered.length,
      cities: filtered.map(c => ({
        slug: c.slug,
        nameEn: c.nameEn,
        nameZh: c.nameZh,
        countryCode: c.countryCode,
        region: c.region,
        currency: c.currency,
        jurisdictionId: c.jurisdictionId,
        colIndexVsNyc: c.colIndexVsNyc,
        defaultReferenceSalaryLocal: c.defaultReferenceSalaryLocal,
        dataSourceTag: c.dataSourceTag,
        lastVerified: c.lastVerified,
        url: `${siteUrl}/city/${c.slug}`
      })),
      popularPairsCount: CITY_PAIRS.length
    },
    { headers: CACHE_HEADERS }
  )
}

export async function handleCalculateTax(request: Request, env: Env): Promise<Response> {
  let body: Record<string, unknown>
  try {
    body = await request.json() as Record<string, unknown>
  } catch {
    return Response.json({ error: 'Invalid JSON request body' }, { status: 400 })
  }

  const citySlug = String(body.citySlug || body.city_slug || '').trim().toLowerCase()
  const grossAnnual = Number(body.grossAnnualLocal ?? body.grossAnnual ?? body.gross_annual)
  const filingStatus = (body.filingStatus === 'married' || body.filing_status === 'married'
    ? 'married'
    : 'single') as FilingStatus
  const expatTaxRegime = body.expatTaxRegime !== undefined
    ? Boolean(body.expatTaxRegime)
    : body.expat_regime !== undefined
      ? Boolean(body.expat_regime)
      : undefined

  const city = getCityBySlug(citySlug)
  if (!city) {
    return Response.json(
      { error: `Unknown citySlug "${citySlug}". Call GET /api/v1/cities for supported slugs.` },
      { status: 400 }
    )
  }
  if (!Number.isFinite(grossAnnual) || grossAnnual < 0 || grossAnnual > 100_000_000) {
    return Response.json({ error: 'grossAnnual must be a finite number between 0 and 100,000,000' }, { status: 400 })
  }

  const tax = calculateTax({
    jurisdictionId: city.jurisdictionId,
    grossAnnualLocal: grossAnnual,
    filingStatus,
    expatTaxRegime: expatTaxRegime ?? (city.jurisdictionId === 'sg')
  })

  const siteUrl = env.SITE_URL || 'https://citynetpay.com'
  return Response.json({
    city: {
      slug: city.slug,
      nameEn: city.nameEn,
      nameZh: city.nameZh,
      currency: city.currency
    },
    tax,
    visualUrl: `${siteUrl}/city/${city.slug}`,
    disclaimer: TAX_DISCLAIMER
  })
}

export async function handleCompareCities(request: Request, env: Env): Promise<Response> {
  let body: Record<string, unknown>
  try {
    body = await request.json() as Record<string, unknown>
  } catch {
    return Response.json({ error: 'Invalid JSON request body' }, { status: 400 })
  }

  const fromCitySlug = String(body.fromCitySlug || body.from_city || '').trim().toLowerCase()
  const toCitySlug = String(body.toCitySlug || body.to_city || '').trim().toLowerCase()
  const fromGross = Number(body.fromGrossAnnualLocal ?? body.from_gross)
  const rawToGross = body.toGrossAnnualLocal ?? body.to_gross
  const toGross = rawToGross !== undefined && rawToGross !== null ? Number(rawToGross) : null

  if (!getCityBySlug(fromCitySlug) || !getCityBySlug(toCitySlug)) {
    return Response.json(
      { error: 'Invalid fromCitySlug or toCitySlug. Call GET /api/v1/cities for supported slugs.' },
      { status: 400 }
    )
  }
  if (!Number.isFinite(fromGross) || fromGross < 0) {
    return Response.json({ error: 'fromGrossAnnualLocal must be a non-negative number' }, { status: 400 })
  }

  const household = (['single', 'couple', 'family'].includes(String(body.household))
    ? String(body.household)
    : 'single') as HouseholdType
  const housing = (['1br-center', '1br-suburb', '3br-family'].includes(String(body.housing))
    ? String(body.housing)
    : household === 'family' ? '3br-family' : '1br-center') as HousingType

  const result = compareCities({
    fromCitySlug,
    toCitySlug,
    fromGrossAnnualLocal: fromGross,
    toGrossAnnualLocal: toGross,
    fromExpatRegime: body.fromExpatRegime !== undefined ? Boolean(body.fromExpatRegime) : undefined,
    toExpatRegime: body.toExpatRegime !== undefined ? Boolean(body.toExpatRegime) : undefined,
    lifestyle: {
      household,
      housing,
      customRentFromLocal: body.customRentFromLocal != null ? Number(body.customRentFromLocal) : null,
      customRentToLocal: body.customRentToLocal != null ? Number(body.customRentToLocal) : null
    }
  })

  const siteUrl = (env.SITE_URL || 'https://citynetpay.com').replace(/\/$/, '')
  const visualUrl = buildCompareVisualUrl(siteUrl, {
    fromCitySlug,
    toCitySlug,
    fromGrossAnnualLocal: fromGross,
    toGrossAnnualLocal: result.to.tax.grossAnnual,
    household,
    housing
  })
  const dossierUrl = `${siteUrl}/dossier/?from=${encodeURIComponent(fromCitySlug)}&fromSalary=${Math.round(fromGross)}&to=${encodeURIComponent(toCitySlug)}&toSalary=${Math.round(result.to.tax.grossAnnual)}`

  return Response.json({
    ...result,
    visualUrl,
    dossierUrl
  })
}

export function handleRoleBenchmark(request: Request, env: Env): Response {
  const url = new URL(request.url)
  const roleSlug = (url.searchParams.get('role_slug') || url.searchParams.get('role') || '').trim().toLowerCase()
  const levelParam = (url.searchParams.get('level') || 'p50').trim().toLowerCase()
  const level = (['p25', 'p50', 'p75', 'p90'].includes(levelParam) ? levelParam : 'p50') as SeniorityLevel
  const citySlug = (url.searchParams.get('city_slug') || url.searchParams.get('city') || '').trim().toLowerCase()
  const siteUrl = (env.SITE_URL || 'https://citynetpay.com').replace(/\/$/, '')

  if (!roleSlug) {
    return Response.json(
      {
        service: 'CityNetPay',
        totalRoles: ROLES.length,
        roles: ROLES.map(r => ({
          slug: r.slug,
          nameEn: r.names.en,
          category: r.category,
          url: `${siteUrl}/role/${r.slug}/`
        }))
      },
      { headers: CACHE_HEADERS }
    )
  }

  const role = getRoleBySlug(roleSlug)
  if (!role) {
    return Response.json(
      { error: `Unknown role_slug "${roleSlug}". Available: ${ROLES.map(r => r.slug).join(', ')}` },
      { status: 400 }
    )
  }

  const ranked = rankCitiesForRole(role.slug, level)
  const filtered = citySlug ? ranked.filter(r => r.city.slug === citySlug) : ranked.slice(0, 10)
  return Response.json(
    {
      role: role.names.en,
      roleSlug: role.slug,
      level,
      source: role.source,
      visualUrl: `${siteUrl}/role/${role.slug}/`,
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
    },
    { headers: CACHE_HEADERS }
  )
}

export function handleCompanySalary(request: Request, env: Env): Response {
  const url = new URL(request.url)
  const q = (url.searchParams.get('q') || url.searchParams.get('company_query') || '').trim().toLowerCase()
  const bandParam = (url.searchParams.get('band') || 'median').trim().toLowerCase()
  const band = (['p25', 'median', 'p75'].includes(bandParam) ? bandParam : 'median') as SalaryBandKey
  const rawOffer = url.searchParams.get('offer_usd')
  const offerUsd = rawOffer !== null && Number.isFinite(Number(rawOffer)) && Number(rawOffer) > 0
    ? Math.round(Number(rawOffer))
    : undefined
  const siteUrl = (env.SITE_URL || 'https://citynetpay.com').replace(/\/$/, '')

  if (!q) {
    return Response.json(
      {
        service: 'CityNetPay',
        meta: COMPANY_DATASET_META,
        totalFeatured: COMPANIES.length,
        topEmployers: COMPANIES.slice(0, 25).map(c => ({
          slug: c.slug,
          name: c.name,
          lcaTotal: c.lcaTotal,
          medianUsd: c.medianUsd,
          p75Usd: c.p75Usd,
          url: `${siteUrl}/company/${c.slug}/`
        }))
      },
      { headers: CACHE_HEADERS }
    )
  }

  const company = getCompanyBySlug(q) || COMPANIES.find(c => c.slug.includes(q) || c.name.toLowerCase().includes(q))
  if (!company) {
    return Response.json(
      { error: `No matching employer found for "${q}" across ${COMPANIES.length} US DOL employers.` },
      { status: 404 }
    )
  }

  const hubs = simulateCompanyAcrossUsHubs(company, offerUsd ?? band)
  const targetOffer = offerUsd ?? company.medianUsd
  const counterTarget = Math.max(targetOffer, company.p75Usd)
  const dossierUrl = `${siteUrl}/dossier/?from=san-francisco&fromSalary=${targetOffer}&to=austin&toSalary=${counterTarget}`

  const offerGrade = offerUsd
    ? {
        offerUsd,
        tier: offerUsd >= company.p75Usd
          ? 'Strong (At or Above Official DOL P75)'
          : offerUsd >= company.medianUsd
            ? 'Market-Competitive (Between DOL Median & P75)'
            : offerUsd >= company.p25Usd
              ? 'Below Median (Between DOL P25 & Median — Room to Counter)'
              : 'Underpaid Alert (Below Official DOL P25)',
        deltaVsMedianUsd: offerUsd - company.medianUsd,
        deltaVsP75Usd: offerUsd - company.p75Usd,
        fiveYearGapToP75Usd: Math.max(0, company.p75Usd - offerUsd) * 5
      }
    : undefined

  return Response.json(
    {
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
      visualUrl: `${siteUrl}/company/${company.slug}/`,
      dossierUrl,
      usHubs: hubs.map(h => ({
        city: h.city.nameEn,
        effectiveTaxRate: h.effectiveTaxRate,
        stateTaxUsd: h.stateTaxUsd,
        netMonthlyUsd: h.netMonthlyUsd,
        monthlySavingsUsd: h.monthlySavingsUsd,
        deltaVsHq5yUsd: h.deltaVsHq5yUsd
      }))
    },
    { headers: CACHE_HEADERS }
  )
}

export function handleCompareCompanyOffers(request: Request, env: Env): Response {
  const url = new URL(request.url)
  const companyA = (url.searchParams.get('company_a') || url.searchParams.get('a') || '').trim()
  const companyB = (url.searchParams.get('company_b') || url.searchParams.get('b') || '').trim()
  if (!companyA || !companyB) {
    return Response.json(
      { error: 'Both company_a and company_b query parameters are required (e.g. ?company_a=openai&company_b=anthropic).' },
      { status: 400 }
    )
  }

  const cityA = url.searchParams.get('city_a') || undefined
  const cityB = url.searchParams.get('city_b') || undefined
  const parseNum = (v: string | null) => (v !== null && Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : undefined)
  const baseA = parseNum(url.searchParams.get('offer_a') || url.searchParams.get('base_a'))
  const baseB = parseNum(url.searchParams.get('offer_b') || url.searchParams.get('base_b'))
  const equityA = parseNum(url.searchParams.get('equity_a'))
  const equityB = parseNum(url.searchParams.get('equity_b'))
  const siteUrl = (env.SITE_URL || 'https://citynetpay.com').replace(/\/$/, '')

  try {
    const res = compareCompanyOffers(
      { companyQuery: companyA, citySlug: cityA, baseUsd: baseA, equityBonusUsd: equityA },
      { companyQuery: companyB, citySlug: cityB, baseUsd: baseB, equityBonusUsd: equityB },
      siteUrl
    )
    return Response.json(res, { headers: CACHE_HEADERS })
  } catch (err: any) {
    return Response.json({ error: err?.message || 'Failed to compare employers' }, { status: 404 })
  }
}

export function handleSearchSponsors(request: Request, env: Env): Response {
  const url = new URL(request.url)
  const dataset = (url.searchParams.get('dataset') || 'us').toLowerCase() === 'uk' ? 'uk' : 'us'
  const q = (url.searchParams.get('q') || '').trim()
  const siteUrl = (env.SITE_URL || 'https://citynetpay.com').replace(/\/$/, '')

  if (dataset === 'uk') {
    const citySlug = (url.searchParams.get('city') || 'all').toLowerCase()
    const gbmOnly = url.searchParams.get('gbm_only') === '1'
    const minScore = Number(url.searchParams.get('min_score') || 0) || 0
    const matches = filterUkSponsors({ citySlug, gbmOnly, minScore, q })
    return Response.json(
      {
        dataset: 'uk',
        meta: UK_SPONSORS_META,
        cities: UK_SPONSOR_CITIES,
        totalMatched: matches.length,
        previewLimit: 15,
        preview: matches.slice(0, 15),
        exportUrl: `${siteUrl}/sponsors/?dataset=uk${citySlug !== 'all' ? `&city=${encodeURIComponent(citySlug)}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`
      },
      { headers: CACHE_HEADERS }
    )
  }

  const state = (url.searchParams.get('state') || 'ALL').toUpperCase()
  const minSalary = Number(url.searchParams.get('min_salary') || 0) || 0
  const permOnly = url.searchParams.get('perm_only') === '1'
  const minScore = Number(url.searchParams.get('min_score') || 0) || 0
  const matches = filterUsSponsors({ state, minSalary, permOnly, minScore, q })
  return Response.json(
    {
      dataset: 'us',
      meta: COMPANY_DATASET_META,
      totalMatched: matches.length,
      previewLimit: 15,
      preview: matches.slice(0, 15).map(c => ({
        slug: c.slug,
        name: c.name,
        sponsorScore: c.sponsorScore,
        topState: c.topState,
        lcaTotal: c.lcaTotal,
        permTotal: c.permTotal,
        topRole: c.topRole,
        medianUsd: c.medianUsd,
        p75Usd: c.p75Usd,
        url: `${siteUrl}/company/${c.slug}/`
      })),
      exportUrl: `${siteUrl}/sponsors/?dataset=us${state !== 'ALL' ? `&state=${encodeURIComponent(state)}` : ''}${minSalary > 0 ? `&minSalary=${minSalary}` : ''}${permOnly ? '&permOnly=1' : ''}`
    },
    { headers: CACHE_HEADERS }
  )
}
