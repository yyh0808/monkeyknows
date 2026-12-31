import type { TaxBreakdown, TaxCalculationInput, TaxJurisdictionId } from '../types/tax'
import { calculateUsTax } from './us'
import { calculateCanadaTax } from './canada'
import { calculateEuropeTax } from './europe'
import { calculateUaeTax } from './uae'
import { calculateApacTax } from './apac'

export function calculateTax(input: TaxCalculationInput): TaxBreakdown {
  const id = input.jurisdictionId
  if (id.startsWith('us-')) return calculateUsTax(input)
  if (id.startsWith('ca-')) return calculateCanadaTax(input)
  if (id === 'ae') return calculateUaeTax(input)
  if (
    id === 'uk' || id === 'de' || id === 'nl' || id === 'ch-zh'
    || id === 'es-md' || id === 'es-ct' || id === 'fr' || id === 'ie' || id === 'pt'
  ) {
    return calculateEuropeTax(input)
  }
  return calculateApacTax(input)
}

export const EXPAT_REGIME_SUPPORTED: Partial<Record<TaxJurisdictionId, Record<string, string>>> = {
  nl: {
    en: '30% Ruling (Skilled Migrant)',
    ja: 'オランダ 30% ルーリング（高度人材免税）',
    de: '30%-Regelung (Fachkräfte-Steuervorteil)',
    fr: 'Régime 30% Ruling (Expatriés)',
    es: 'Regla del 30% (Expatriados)',
    ko: '네덜란드 30% 룰링 (외국인 감면)',
    zh: '荷兰 30% 外籍免税政策'
  },
  'es-md': {
    en: 'Beckham Law (24% Flat)',
    ja: 'ベッカム法（一律 24%）',
    de: 'Beckham-Gesetz (24% Pauschalsteuer)',
    fr: 'Loi Beckham (Taux fixe 24%)',
    es: 'Ley Beckham (24% fijo)',
    ko: '베컴법 (24% 단일세율)',
    zh: '西班牙贝克汉姆法案 (24% 固定税)'
  },
  'es-ct': {
    en: 'Beckham Law (24% Flat)',
    ja: 'ベッカム法（一律 24%）',
    de: 'Beckham-Gesetz (24% Pauschalsteuer)',
    fr: 'Loi Beckham (Taux fixe 24%)',
    es: 'Ley Beckham (24% fijo)',
    ko: '베컴법 (24% 단일세율)',
    zh: '西班牙贝克汉姆法案 (24% 固定税)'
  },
  pt: {
    en: 'IFICI / NHR 2.0 (20% Flat)',
    ja: 'ポルトガル IFICI / NHR 2.0（一律 20%）',
    de: 'IFICI / NHR 2.0 (20% Pauschalsteuer)',
    fr: 'Régime IFICI / NHR 2.0 (20% fixe)',
    es: 'Régimen IFICI / NHR 2.0 (20% fijo)',
    ko: '포르투갈 IFICI / NHR 2.0 (20% 단일)',
    zh: '葡萄牙 IFICI / NHR 2.0 (20% 固定税)'
  },
  sg: {
    en: 'Employment Pass (0% CPF)',
    ja: '就労ビザ EP（CPF 免除）',
    de: 'Employment Pass (0% CPF)',
    fr: 'Employment Pass (0% CPF)',
    es: 'Employment Pass (0% CPF)',
    ko: '취업비자 EP (CPF 면제)',
    zh: '外籍 EP 签证（免缴 CPF）'
  },
  kr: {
    en: 'Foreign Flat Tax (19%)',
    ja: '韓国 外国人一律税率 (19%)',
    de: 'Ausländer-Pauschalsteuer (19%)',
    fr: 'Impôt forfaitaire expatrié (19%)',
    es: 'Impuesto fijo extranjero (19%)',
    ko: '외국인 단일세율 (19%)',
    zh: '韩国外籍固定税率 (19%)'
  }
}
