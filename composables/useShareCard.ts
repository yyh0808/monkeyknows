import type { ComparisonResult } from '#shared/types/compare'
import { formatMoney } from '#shared/engine/compare'

/**
 * Pure client-side HTML5 Canvas generator for a crisp 1200x630 Offer Verdict Card PNG.
 * Zero server cost, optimized for Reddit, Blind, X, and Xiaohongshu sharing.
 */
export function useShareCard() {
  const downloadVerdictCard = (result: ComparisonResult, lang: 'en' | 'zh' = 'en') => {
    if (!import.meta.client) return

    const width = 1200
    const height = 630
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const isZh = lang === 'zh'
    const fromName = isZh ? result.from.city.nameZh : result.from.city.nameEn
    const toName = isZh ? result.to.city.nameZh : result.to.city.nameEn

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, width, height)
    bg.addColorStop(0, '#09090b')
    bg.addColorStop(1, '#111827')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)

    // Subtle accent top bar
    const accent = ctx.createLinearGradient(0, 0, width, 0)
    accent.addColorStop(0, '#10b981')
    accent.addColorStop(1, '#06b6d4')
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, width, 8)

    // Brand Header
    ctx.fillStyle = '#10b981'
    ctx.font = 'bold 26px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText('CityNetPay.com', 56, 68)

    ctx.fillStyle = '#9ca3af'
    ctx.font = '18px system-ui, -apple-system, sans-serif'
    ctx.fillText(
      isZh ? '2026 真实税后薪资与跨城购买力结论卡' : '2026 After-Tax Salary & Relocation Verdict Card',
      290,
      67
    )

    // Title
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 46px system-ui, -apple-system, sans-serif'
    ctx.fillText(`${fromName}  vs  ${toName}`, 56, 138)

    // Verdict Highlight Pill
    const diff = result.monthlySavingsDiffUsd
    const winnerText = result.winner === 'tie'
      ? (isZh ? '财务基本持平（差距 < $50/月）' : 'Financial Tie (< $50/mo difference)')
      : result.winner === 'to'
        ? (isZh
            ? `${toName} 每月多存 ${formatMoney(Math.abs(diff), 'USD')} · 5 年多存 ${formatMoney(Math.abs(result.fiveYearSavingsDiffUsd), 'USD')}`
            : `${toName} saves +${formatMoney(Math.abs(diff), 'USD')}/mo (+${formatMoney(Math.abs(result.fiveYearSavingsDiffUsd), 'USD')} over 5 yrs)`)
        : (isZh
            ? `${fromName} 每月多存 ${formatMoney(Math.abs(diff), 'USD')} · 5 年多存 ${formatMoney(Math.abs(result.fiveYearSavingsDiffUsd), 'USD')}`
            : `${fromName} saves +${formatMoney(Math.abs(diff), 'USD')}/mo (+${formatMoney(Math.abs(result.fiveYearSavingsDiffUsd), 'USD')} over 5 yrs)`)

    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)'
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(56, 166, 1088, 66, 12)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#34d399'
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif'
    ctx.fillText(winnerText, 82, 208)

    // Two city comparison cards
    const drawCard = (x: number, snap: typeof result.from, label: string, isWinner: boolean) => {
      ctx.fillStyle = '#18181b'
      ctx.strokeStyle = isWinner ? '#10b981' : '#27272a'
      ctx.lineWidth = isWinner ? 2.5 : 1.5
      ctx.beginPath()
      ctx.roundRect(x, 260, 524, 270, 16)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = '#a1a1aa'
      ctx.font = '16px system-ui, -apple-system, sans-serif'
      ctx.fillText(label, x + 28, 296)

      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 30px system-ui, -apple-system, sans-serif'
      ctx.fillText(isZh ? snap.city.nameZh : snap.city.nameEn, x + 28, 336)

      const rows: Array<[string, string, string]> = [
        [isZh ? '税前年薪' : 'Gross Annual', formatMoney(snap.tax.grossAnnual, snap.city.currency), '#e4e4e7'],
        [isZh ? '综合有效税率' : 'Effective Tax + Social', `${(snap.tax.effectiveTaxRate * 100).toFixed(1)}%`, '#f59e0b'],
        [isZh ? '税后月到手' : 'Net Take-Home / mo', `${formatMoney(snap.tax.netMonthly, snap.city.currency)} (${formatMoney(snap.netMonthlyUsd, 'USD')})`, '#e4e4e7'],
        [isZh ? '月生活开支' : 'Living Costs / mo', `${formatMoney(snap.expenses.totalMonthlyLocal, snap.city.currency)} (${formatMoney(snap.expenses.totalMonthlyUsd, 'USD')})`, '#fca5a5'],
        [isZh ? '每月真实结余' : 'Monthly Net Savings', `${formatMoney(snap.monthlySavingsUsd, 'USD')} / mo`, snap.monthlySavingsUsd >= 0 ? '#34d399' : '#f87171']
      ]

      let y = 382
      for (const [k, v, color] of rows) {
        ctx.fillStyle = '#a1a1aa'
        ctx.font = '18px system-ui, -apple-system, sans-serif'
        ctx.fillText(k, x + 28, y)

        ctx.fillStyle = color
        ctx.font = 'bold 18px ui-monospace, SFMono-Regular, Menlo, monospace'
        const tw = ctx.measureText(v).width
        ctx.fillText(v, x + 496 - tw, y)
        y += 34
      }
    }

    drawCard(56, result.from, isZh ? '当前城市' : 'CURRENT CITY', result.winner === 'from')
    drawCard(620, result.to, isZh ? '目标城市 / 新 Offer' : 'TARGET OFFER', result.winner === 'to')

    // Footer line: Break-even salary + attribution
    const eqStr = formatMoney(result.equivalent.requiredGrossLocal, result.to.city.currency)
    ctx.fillStyle = '#d4d4d8'
    ctx.font = '18px system-ui, -apple-system, sans-serif'
    ctx.fillText(
      isZh
        ? `等效打平年薪：在${toName}需税前 ${eqStr}/年  |  汇率日期：${result.fxDate}`
        : `Break-Even Target in ${toName}: ${eqStr}/yr gross  |  FX Date: ${result.fxDate}`,
      56,
      584
    )

    ctx.fillStyle = '#71717a'
    ctx.font = '16px ui-monospace, SFMono-Regular, Menlo, monospace'
    const urlText = `https://citynetpay.com/compare/${result.from.city.slug}-vs-${result.to.city.slug}`
    const uw = ctx.measureText(urlText).width
    ctx.fillText(urlText, width - 56 - uw, 584)

    // Trigger download
    const link = document.createElement('a')
    link.download = `citynetpay-${result.from.city.slug}-vs-${result.to.city.slug}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return { downloadVerdictCard }
}
