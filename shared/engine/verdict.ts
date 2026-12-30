import type { CityFinancialSnapshot, EquivalentSalaryResult } from '../types/compare'

function fmtSimple(amount: number, currency: string): string {
  const symbols: Record<string, string> = {
    USD: '$',
    CAD: 'CA$',
    GBP: '£',
    EUR: '€',
    CHF: 'CHF ',
    AED: 'AED ',
    SGD: 'S$',
    JPY: '¥',
    KRW: '₩',
    AUD: 'A$',
    CNY: '¥',
    HKD: 'HK$'
  }
  const sym = symbols[currency] ?? `${currency} `
  return `${amount < 0 ? '-' : ''}${sym}${Math.round(Math.abs(amount)).toLocaleString('en-US')}`
}

export function buildVerdictSummary(params: {
  from: CityFinancialSnapshot
  to: CityFinancialSnapshot
  equivalent: EquivalentSalaryResult
  monthlySavingsDiffUsd: number
  fiveYearSavingsDiffUsd: number
  winner: 'from' | 'to' | 'tie'
}): { verdictEn: string; verdictZh: string } {
  const { from, to, equivalent, monthlySavingsDiffUsd, fiveYearSavingsDiffUsd, winner } = params
  const fromGrossStr = fmtSimple(from.tax.grossAnnual, from.city.currency)
  const toGrossStr = fmtSimple(to.tax.grossAnnual, to.city.currency)
  const eqGrossStr = fmtSimple(equivalent.requiredGrossLocal, to.city.currency)
  const absMonthlyUsd = fmtSimple(Math.abs(monthlySavingsDiffUsd), 'USD')
  const absFiveYrUsd = fmtSimple(Math.abs(fiveYearSavingsDiffUsd), 'USD')

  const fromTaxPct = (from.tax.effectiveTaxRate * 100).toFixed(1)
  const toTaxPct = (to.tax.effectiveTaxRate * 100).toFixed(1)

  if (winner === 'tie') {
    return {
      verdictEn: `Financial tie: ${toGrossStr} in ${to.city.nameEn} (${toTaxPct}% effective tax) leaves virtually the same monthly disposable savings as ${fromGrossStr} in ${from.city.nameEn} (${fromTaxPct}% effective tax). Your break-even target in ${to.city.nameEn} is ${eqGrossStr}/yr.`,
      verdictZh: `财务基本持平：${to.city.nameZh}年薪 ${toGrossStr}（综合税率 ${toTaxPct}%）与${from.city.nameZh}年薪 ${fromGrossStr}（综合税率 ${fromTaxPct}%）的每月真实结余几乎一致。在${to.city.nameZh}维持同等净储蓄的等效税前年薪为 ${eqGrossStr}。`
    }
  }

  if (winner === 'to') {
    return {
      verdictEn: `${to.city.nameEn} comes ahead by ${absMonthlyUsd}/month (${absFiveYrUsd} over 5 years): earning ${toGrossStr} in ${to.city.nameEn} (${toTaxPct}% effective tax) beats ${fromGrossStr} in ${from.city.nameEn} (${fromTaxPct}% tax). You only need ${eqGrossStr}/yr in ${to.city.nameEn} to match your current savings.`,
      verdictZh: `${to.city.nameZh}每月多存 ${absMonthlyUsd}（5 年累计多存 ${absFiveYrUsd}）：${to.city.nameZh}年薪 ${toGrossStr}（综合税率 ${toTaxPct}%）扣除房租与生活费后的真实结余高于${from.city.nameZh}的 ${fromGrossStr}（税率 ${fromTaxPct}%）。在${to.city.nameZh}只需拿到 ${eqGrossStr}/年 即可打平现有储蓄水平。`
    }
  }

  return {
    verdictEn: `${from.city.nameEn} stays ahead by ${absMonthlyUsd}/month (${absFiveYrUsd} over 5 years): ${toGrossStr} in ${to.city.nameEn} (${toTaxPct}% effective tax) falls short of ${fromGrossStr} in ${from.city.nameEn} (${fromTaxPct}% tax). Ask for at least ${eqGrossStr}/yr in ${to.city.nameEn} to break even on real savings.`,
    verdictZh: `${from.city.nameZh}每月多存 ${absMonthlyUsd}（5 年累计多存 ${absFiveYrUsd}）：${to.city.nameZh}年薪 ${toGrossStr}（综合税率 ${toTaxPct}%）的真实可支配结余低于${from.city.nameZh}的 ${fromGrossStr}（税率 ${fromTaxPct}%）。如考虑搬迁，建议在${to.city.nameZh}至少谈到 ${eqGrossStr}/年 才能打平净储蓄。`
  }
}

export interface PairFaqItem {
  qEn: string
  aEn: string
  qZh: string
  aZh: string
}

export function buildPairFaqs(
  from: CityFinancialSnapshot,
  to: CityFinancialSnapshot,
  equivalent: EquivalentSalaryResult
): PairFaqItem[] {
  const fromGrossStr = fmtSimple(from.tax.grossAnnual, from.city.currency)
  const eqGrossStr = fmtSimple(equivalent.requiredGrossLocal, to.city.currency)
  const fromTaxPct = (from.tax.effectiveTaxRate * 100).toFixed(1)
  const toTaxPct = (to.tax.effectiveTaxRate * 100).toFixed(1)
  const fromRentStr = fmtSimple(from.expenses.rent, from.city.currency)
  const toRentStr = fmtSimple(to.expenses.rent, to.city.currency)

  return [
    {
      qEn: `What salary in ${to.city.nameEn} is equivalent to ${fromGrossStr} in ${from.city.nameEn}?`,
      aEn: `After accounting for income taxes, mandatory social contributions, and monthly housing/living expenses, you need approximately ${eqGrossStr} gross per year in ${to.city.nameEn} to achieve the same monthly USD savings as ${fromGrossStr} in ${from.city.nameEn}.`,
      qZh: `在${to.city.nameZh}拿多少年薪，才相当于${from.city.nameZh}的 ${fromGrossStr}？`,
      aZh: `综合计算两国/两地真实个税、强制社保以及房租和日常开销后，在${to.city.nameZh}大约需要税前 ${eqGrossStr}/年，才能获得与${from.city.nameZh} ${fromGrossStr} 相同的每月净储蓄能力。`
    },
    {
      qEn: `How do taxes compare between ${from.city.nameEn} and ${to.city.nameEn}?`,
      aEn: `At the current simulation inputs, the effective combined tax and social security burden is ${fromTaxPct}% in ${from.city.nameEn} versus ${toTaxPct}% in ${to.city.nameEn}. ${to.tax.warnings[0] || from.tax.warnings[0] || ''}`.trim(),
      qZh: `${from.city.nameZh}和${to.city.nameZh}的综合税负差距有多大？`,
      aZh: `按当前输入年薪测算，${from.city.nameZh}的综合个税及强制社保有效税率为 ${fromTaxPct}%，而${to.city.nameZh}为 ${toTaxPct}%。`
    },
    {
      qEn: `How much does rent differ between ${from.city.nameEn} and ${to.city.nameEn}?`,
      aEn: `Under the selected housing tier, benchmark monthly rent is ${fromRentStr} in ${from.city.nameEn} compared to ${toRentStr} in ${to.city.nameEn}. You can drag the custom rent sliders above if you already have a specific neighborhood or apartment quote.`,
      qZh: `${from.city.nameZh}与${to.city.nameZh}的房租开销差多少？`,
      aZh: `按当前所选居住规格，${from.city.nameZh}基准月租约 ${fromRentStr}，${to.city.nameZh}约 ${toRentStr}。如果你已有目标小区或实际租金报价，可直接拖动页面上方房租滑块即时重算。`
    },
    {
      qEn: `Where do CityNetPay's tax and cost-of-living numbers come from?`,
      aEn: `Tax brackets come directly from published 2025/2026 official tax authorities (${from.tax.sourceName}; ${to.tax.sourceName}). Cost-of-living baselines combine official open statistics (World Bank ICP, OECD, Eurostat, US BEA) rather than unverified anonymous crowdsourcing.`,
      qZh: `CityNetPay 的税率和生活成本数据来源是什么？`,
      aZh: `税档均来自官方税务机构公开税表（${from.tax.sourceName}；${to.tax.sourceName}），生活成本基准结合世界银行 ICP、OECD、Eurostat 与美国 BEA 等官方公开统计，而非易失真的匿名众包。`
    }
  ]
}
