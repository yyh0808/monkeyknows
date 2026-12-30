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
  if (id === 'uk' || id === 'de' || id === 'nl' || id === 'ch-zh' || id === 'es-md' || id === 'es-ct') {
    return calculateEuropeTax(input)
  }
  return calculateApacTax(input)
}

export const EXPAT_REGIME_SUPPORTED: Partial<Record<TaxJurisdictionId, { labelEn: string; labelZh: string }>> = {
  nl: { labelEn: '30% Ruling (Skilled Migrant)', labelZh: '荷兰 30% 外籍免税政策' },
  'es-md': { labelEn: 'Beckham Law (24% Flat)', labelZh: '西班牙贝克汉姆法案 (24% 固定税)' },
  'es-ct': { labelEn: 'Beckham Law (24% Flat)', labelZh: '西班牙贝克汉姆法案 (24% 固定税)' },
  sg: { labelEn: 'Employment Pass (0% CPF)', labelZh: '外籍 EP 签证（免缴 CPF）' },
  kr: { labelEn: 'Foreign Flat Tax (19%)', labelZh: '韩国外籍固定税率 (19%)' }
}
