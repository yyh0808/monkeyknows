import roleDataRaw from '../data/role-benchmarks.json'
import fxVolRaw from '../data/fx-volatility.json'
import { CITIES, DEFAULT_LIFESTYLE, buildCitySnapshot } from './compare'
import type { CityProfile } from '../types/city'
import type { SupportedLocale } from '../i18n/catalog'

export type SeniorityLevel = 'p25' | 'p50' | 'p75' | 'p90'

export interface RoleSalaryBands {
  p25: number
  p50: number
  p75: number
  p90: number
}

export interface RoleBenchmarkProfile {
  slug: string
  category: string
  names: Record<SupportedLocale, string>
  source: string
  byCity: Record<string, RoleSalaryBands>
}

export interface FxVolatilityMetric {
  currency: string
  latestRatePerUsd: number
  high52w: number
  low52w: number
  avg52w: number
  range52wPct: number
  annualizedVolPct: number
  change90dPct: number
  tradingDays: number
  asOf: string
}

export interface RoleCityRankedRow {
  rank: number
  city: CityProfile
  grossLocal: number
  grossUsd: number
  effectiveTaxRate: number
  netAnnualLocal: number
  netMonthlyLocal: number
  netMonthlyUsd: number
  livingMonthlyUsd: number
  monthlySavingsUsd: number
  fiveYearSavingsUsd: number
  bands: RoleSalaryBands
}

export const ROLE_DATASET_META = {
  updatedAt: roleDataRaw.updatedAt,
  totalRoles: roleDataRaw.totalRoles,
  totalBenchmarks: roleDataRaw.totalBenchmarks,
  warehouse: roleDataRaw.warehouse
}

export const ROLES: RoleBenchmarkProfile[] = roleDataRaw.roles as RoleBenchmarkProfile[]

export const FX_VOLATILITY_META = {
  asOf: fxVolRaw.asOf,
  windowStart: fxVolRaw.windowStart,
  tradingDays: fxVolRaw.tradingDays,
  source: fxVolRaw.source
}

const FX_METRICS_MAP = fxVolRaw.metrics as Record<string, FxVolatilityMetric>

export function getFxVolatilityMetric(currency: string): FxVolatilityMetric | undefined {
  return FX_METRICS_MAP[currency.toUpperCase()]
}

export function getRoleBySlug(slug: string): RoleBenchmarkProfile | undefined {
  return ROLES.find(r => r.slug === slug)
}

export function getRoleName(role: RoleBenchmarkProfile, locale: SupportedLocale): string {
  return role.names[locale] || role.names.en
}

export function rankCitiesForRole(
  roleSlug: string,
  level: SeniorityLevel = 'p50'
): RoleCityRankedRow[] {
  const role = getRoleBySlug(roleSlug)
  if (!role) return []

  const ranked = CITIES.map(city => {
    const bands = role.byCity[city.slug] || {
      p25: Math.round(city.defaultReferenceSalaryLocal * 0.75),
      p50: city.defaultReferenceSalaryLocal,
      p75: Math.round(city.defaultReferenceSalaryLocal * 1.3),
      p90: Math.round(city.defaultReferenceSalaryLocal * 1.65)
    }
    const grossLocal = bands[level]
    const snap = buildCitySnapshot(city, grossLocal, DEFAULT_LIFESTYLE, {
      filingStatus: 'single',
      expatTaxRegime: city.jurisdictionId === 'sg'
    })
    const fxMetric = getFxVolatilityMetric(city.currency)
    const ratePerUsd = fxMetric?.latestRatePerUsd || 1
    const grossUsd = Math.round(grossLocal / ratePerUsd)

    return {
      rank: 0,
      city,
      grossLocal,
      grossUsd,
      effectiveTaxRate: snap.tax.effectiveTaxRate,
      netAnnualLocal: snap.tax.netAnnual,
      netMonthlyLocal: snap.tax.netMonthly,
      netMonthlyUsd: snap.netMonthlyUsd,
      livingMonthlyUsd: snap.expenses.totalMonthlyUsd,
      monthlySavingsUsd: snap.monthlySavingsUsd,
      fiveYearSavingsUsd: snap.fiveYearSavingsUsd,
      bands
    }
  }).sort((a, b) => b.monthlySavingsUsd - a.monthlySavingsUsd)

  return ranked.map((row, idx) => ({ ...row, rank: idx + 1 }))
}

export function buildRoleSeo(role: RoleBenchmarkProfile, locale: SupportedLocale): {
  title: string
  description: string
} {
  const name = getRoleName(role, locale)
  const map: Record<SupportedLocale, { title: string; description: string }> = {
    en: {
      title: `${name} Salary & After-Tax Savings Across 30 Global Cities (2026)`,
      description: `Compare 2026 ${name} P25, median, P75, and P90 salaries after income tax, social security, and rent across 30 major cities ranked by monthly USD net savings.`
    },
    ja: {
      title: `${name} 世界30都市 年収・手取り・実質貯蓄ランキング (2026)`,
      description: `2026年最新税率で${name}のP25〜P90年収を世界30都市で徹底比較。税引後手取りと都心家賃控除後の月間USD貯蓄額を算出。`
    },
    de: {
      title: `${name} Gehalt & Nettogehalt in 30 Weltstädten im Vergleich (2026)`,
      description: `Vergleichen Sie 2026er ${name}-Gehälter (P25 bis P90) nach Steuern, Sozialabgaben und Miete in 30 globalen Metropolen.`
    },
    fr: {
      title: `Salaire ${name} : Net & Épargne dans 30 Villes Mondiales (2026)`,
      description: `Comparez les salaires 2026 de ${name} (P25 à P90) après impôts, cotisations sociales et loyer dans 30 métropoles mondiales.`
    },
    es: {
      title: `Salario de ${name}: Neto y Ahorro Real en 30 Ciudades Globales (2026)`,
      description: `Compara salarios 2026 de ${name} (P25 a P90) después de impuestos y vivienda en 30 ciudades globales ordenadas por ahorro mensual en USD.`
    },
    ko: {
      title: `${name} 전 세계 30개 도시 연봉·실수령액·저축액 순위 (2026)`,
      description: `2026년 공식 세율 기준으로 ${name}의 P25~P90 연봉과 세후 월급, 주거비 공제 후 실질 저축액을 30개 도시별로 비교합니다.`
    },
    zh: {
      title: `2026 全球 30 城「${name}」税后年薪与真实储蓄力排行榜`,
      description: `基于 2026 官方税率与生活成本基准，对比全球 30 座热门城市${name}（P25/中位数/P75/P90）真实税后实得与 5 年净储蓄。`
    }
  }
  return map[locale]
}
