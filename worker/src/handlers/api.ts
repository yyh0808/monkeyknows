import {
  CITIES,
  CITY_PAIRS,
  FX_RATES,
  TAX_DISCLAIMER,
  buildCompareVisualUrl,
  compareCities,
  getCityBySlug
} from '../../../shared/engine/compare'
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
  const grossAnnual = Number(body.grossAnnual ?? body.gross_annual)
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

  const siteUrl = env.SITE_URL || 'https://citynetpay.com'
  const visualUrl = buildCompareVisualUrl(siteUrl, {
    fromCitySlug,
    toCitySlug,
    fromGrossAnnualLocal: fromGross,
    toGrossAnnualLocal: result.to.tax.grossAnnual,
    household,
    housing
  })

  return Response.json({
    ...result,
    visualUrl
  })
}
