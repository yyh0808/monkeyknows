import ukSponsorsRaw from '../data/uk-sponsors.json'

export interface UkSponsorCitySummary {
  slug: string
  cityNorm: string
  name: string
  region: string
  totalSponsors: number
  skilledWorkerCount: number
  aRatedCount: number
  gbmCount: number
}

export interface UkSponsorProfile {
  name: string
  citySlug: string
  town: string
  routes: string
  sponsorScore: number
  isGbm: boolean
  isPremium: boolean
}

type CompactUkTuple = [string, string, string, string, number, number, number]

export const UK_SPONSORS_META = {
  updatedAt: ukSponsorsRaw.updatedAt,
  source: ukSponsorsRaw.source,
  warehouseTotalSponsors: ukSponsorsRaw.warehouseTotalSponsors,
  warehouseSkilledWorker: ukSponsorsRaw.warehouseSkilledWorker,
  warehouseARated: ukSponsorsRaw.warehouseARated,
  featuredCount: ukSponsorsRaw.featuredCount
}

export const UK_SPONSOR_CITIES: UkSponsorCitySummary[] = ukSponsorsRaw.cities as UkSponsorCitySummary[]

const CITY_BY_SLUG = new Map<string, UkSponsorCitySummary>(UK_SPONSOR_CITIES.map(c => [c.slug, c]))

export const UK_SPONSORS: UkSponsorProfile[] = (ukSponsorsRaw.sponsors as CompactUkTuple[]).map(raw => ({
  name: raw[0],
  citySlug: raw[1],
  town: raw[2],
  routes: raw[3],
  sponsorScore: raw[4],
  isGbm: raw[5] === 1,
  isPremium: raw[6] === 1
}))

export function getUkSponsorCityBySlug(slug: string): UkSponsorCitySummary | undefined {
  return CITY_BY_SLUG.get(slug.toLowerCase())
}

export interface UkSponsorFilter {
  q?: string
  citySlug?: string
  gbmOnly?: boolean
  premiumOnly?: boolean
  minScore?: number
}

export function filterUkSponsors(filter: UkSponsorFilter = {}): UkSponsorProfile[] {
  const q = (filter.q || '').trim().toLowerCase()
  const citySlug = (filter.citySlug || '').trim().toLowerCase()
  const gbmOnly = Boolean(filter.gbmOnly)
  const premiumOnly = Boolean(filter.premiumOnly)
  const minScore = Number(filter.minScore) || 0

  return UK_SPONSORS.filter(s => {
    if (citySlug && citySlug !== 'all' && s.citySlug !== citySlug) return false
    if (gbmOnly && !s.isGbm) return false
    if (premiumOnly && !s.isPremium) return false
    if (minScore > 0 && s.sponsorScore < minScore) return false
    if (q) {
      const hay = `${s.name} ${s.town} ${s.routes}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}

function csvCell(val: string | number): string {
  const s = String(val ?? '')
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function serializeUkSponsorsCsv(rows: UkSponsorProfile[]): string {
  const header = [
    'Organisation Name',
    'UK Hub City',
    'Town/City (GOV.UK)',
    'Sponsor Score (0-100)',
    'Rating',
    'Licensed Routes',
    'Global Business Mobility',
    'UK Home Office Premium'
  ].join(',')

  const lines = rows.map(s => [
    csvCell(s.name),
    csvCell(getUkSponsorCityBySlug(s.citySlug)?.name || s.citySlug),
    csvCell(s.town),
    s.sponsorScore,
    'Worker (A rating)',
    csvCell(s.routes),
    s.isGbm ? 'Yes' : 'No',
    s.isPremium ? 'Yes' : 'No'
  ].join(','))

  return `\uFEFF${header}\n${lines.join('\n')}\n`
}
