<script setup lang="ts">
import {
  CITIES,
  compareCities,
  formatMoney,
  getCityBySlug
} from '#shared/engine/compare'
import { FX_VOLATILITY_META, getFxVolatilityMetric } from '#shared/engine/roles'
import { buildLocalizedVerdict, getCityName, normalizeLocale, type SupportedLocale } from '#shared/i18n/catalog'
import type { HouseholdType, HousingType } from '#shared/types/compare'

const route = useRoute()
const localePath = useLocalePath()
const { locale } = useI18n()
const config = useRuntimeConfig()
const currentLocale = computed(() => normalizeLocale(locale.value))

const COPY: Record<SupportedLocale, {
  pageTitle: string
  backLabel: string
  unlockCta: string
  payCta: string
  printCta: string
  oneTimeBadge: string
  gateTitle: string
  gateSub: string
  f1: string
  f2: string
  f3: string
  f4: string
  previewTag: string
  s1: string
  s2: string
  s3a: string
  s3b: string
  s4: string
  unlockedBanner: string
}> = {
  en: {
    pageTitle: 'Executive Relocation & Offer Negotiation PDF Dossier',
    backLabel: 'Back to Comparator',
    unlockCta: 'Unlock Full PDF Dossier · $9.90',
    payCta: 'Unlock Now · $9.90 (Stripe)',
    printCta: 'Save / Print Full PDF',
    oneTimeBadge: 'One-Time Payment · $9.90 USD · Instant Access',
    gateTitle: 'Unlock Sections 2–4 & Boardroom-Ready PDF Export',
    gateSub: 'Negotiate a stronger relocation package using verifiable 2026 tax schedules, ±10% FX stress math, and 5-year wealth modeling.',
    f1: 'Section 2: 3-Tier Counter-Offer Negotiation Matrix (Baseline vs Break-Even vs +15% Target Ask)',
    f2: 'Section 3: ±10% FX Volatility Stress Test & 1/3/5-Year Compounded Net Wealth Model',
    f3: 'Section 4: Statutory Tax-Trap Audit & First-90-Days Tax/Banking Relocation Checklist',
    f4: 'Instant Clean PDF Export: A4/Letter print-optimized layout ready to share with HR or your partner',
    previewTag: 'Blurred Preview — Included in Full Dossier',
    s1: '1. Executive Verdict & Break-Even Anchor',
    s2: '2. Offer Negotiation & Counter-Proposal Matrix',
    s3a: '3A. ±10% Exchange Rate Volatility Stress Test',
    s3b: '3B. 1 / 3 / 5-Year Compounded Net Wealth Projection (5% Annual Return)',
    s4: '4. Statutory Tax-Trap Audit & First-90-Days Action Plan',
    unlockedBanner: 'Unlocked! Full Executive Dossier ready.'
  },
  ja: {
    pageTitle: '海外転職・オファー交渉用 エグゼクティブPDFレポート',
    backLabel: '比較画面に戻る',
    unlockCta: '完全版PDFレポートを購入 · $9.90',
    payCta: 'Stripeで即時購入 · $9.90',
    printCta: 'PDFとして保存 / 印刷',
    oneTimeBadge: '買い切り $9.90 USD · 即時アンロック',
    gateTitle: '第2〜4章＆印刷用PDFエクスポートをアンロック',
    gateSub: '2026年公式税率表・為替±10%ストレステスト・5年間複利資産試算で、根拠ある年収交渉を実現します。',
    f1: '第2章：3段階カウンターオファー交渉マトリクス（提示額 / 損益分岐 / +15%目標）',
    f2: '第3章：為替±10%変動ストレステスト＆1・3・5年複利純資産シミュレーション',
    f3: '第4章：各国税制トラップ監査＆移住後90日間の税務・銀行チェックリスト',
    f4: '即時PDF出力：A4印刷最適化レイアウトでパートナーやHRとの共有に最適',
    previewTag: 'ぼかしプレビュー（完全版に含まれます）',
    s1: '1. エグゼクティブ結論・損益分岐年収アンカー',
    s2: '2. 3段階オファー交渉・カウンター提示マトリクス',
    s3a: '3A. 為替レート ±10% 変動ストレステスト',
    s3b: '3B. 1年・3年・5年 複利純資産シミュレーション（年利5%想定）',
    s4: '4. 税制トラップ監査＆移住後90日アクションプラン',
    unlockedBanner: '購入確認完了！完全版PDFレポートが利用可能です。'
  },
  de: {
    pageTitle: 'Executive Gehalts- & Umzugs-Dossier (PDF)',
    backLabel: 'Zurück zum Vergleich',
    unlockCta: 'Vollständiges PDF-Dossier · $9.90',
    payCta: 'Jetzt freischalten · $9.90 (Stripe)',
    printCta: 'Als PDF speichern / drucken',
    oneTimeBadge: 'Einmalzahlung · $9.90 USD · Sofortzugang',
    gateTitle: 'Abschnitte 2–4 & druckfertigen PDF-Export freischalten',
    gateSub: 'Verhandeln Sie Ihr Umzugspaket mit belastbaren 2026er Steuertabellen, ±10% FX-Stresstest und 5-Jahres-Vermögensmodell.',
    f1: 'Abschnitt 2: 3-Stufen-Gegenangebot-Matrix (Basis / Break-Even / +15% Ziel)',
    f2: 'Abschnitt 3: ±10% Wechselkurs-Stresstest & 1/3/5-Jahres-Vermögensprognose',
    f3: 'Abschnitt 4: Steuerfallen-Audit & 90-Tage-Checkliste für Steuern & Banking',
    f4: 'Sofortiger A4-PDF-Export ohne Werbung oder Navigationsleisten',
    previewTag: 'Vorschau (im vollständigen Dossier enthalten)',
    s1: '1. Executive-Fazit & Break-Even-Gehaltsanker',
    s2: '2. Verhandlungs- & Gegenangebot-Matrix',
    s3a: '3A. ±10% Wechselkurs-Stresstest',
    s3b: '3B. 1 / 3 / 5-Jahres-Vermögensentwicklung (5% Rendite p.a.)',
    s4: '4. Steuerfallen-Audit & 90-Tage-Aktionsplan',
    unlockedBanner: 'Freigeschaltet! Ihr vollständiges Dossier ist bereit.'
  },
  fr: {
    pageTitle: 'Dossier PDF Exécutif de Négociation & Expatriation',
    backLabel: 'Retour au comparateur',
    unlockCta: 'Débloquer le PDF complet · $9.90',
    payCta: 'Débloquer via Stripe · $9.90',
    printCta: 'Enregistrer / Imprimer en PDF',
    oneTimeBadge: 'Paiement unique · $9.90 USD · Accès immédiat',
    gateTitle: 'Débloquez les sections 2 à 4 et l’export PDF haute qualité',
    gateSub: 'Appuyez votre négociation salariale sur les barèmes fiscaux 2026, un stress-test change ±10% et une projection sur 5 ans.',
    f1: 'Section 2 : Matrice de contre-offre en 3 scénarios (Offre / Équilibre / +15%)',
    f2: 'Section 3 : Stress-test de change ±10% & patrimoine composé sur 1/3/5 ans',
    f3: 'Section 4 : Audit des pièges fiscaux & plan d’action des 90 premiers jours',
    f4: 'Export PDF A4 instantané et épuré, prêt à partager',
    previewTag: 'Aperçu flouté (inclus dans le dossier complet)',
    s1: '1. Verdict exécutif & salaire d’équilibre',
    s2: '2. Matrice de négociation et contre-proposition',
    s3a: '3A. Stress-test de change ±10%',
    s3b: '3B. Projection de patrimoine composé sur 1 / 3 / 5 ans (5%/an)',
    s4: '4. Audit fiscal & plan d’action 90 jours',
    unlockedBanner: 'Paiement confirmé ! Votre dossier complet est prêt.'
  },
  es: {
    pageTitle: 'Informe PDF Ejecutivo de Negociación y Reubicación',
    backLabel: 'Volver al comparador',
    unlockCta: 'Desbloquear PDF completo · $9.90',
    payCta: 'Pagar $9.90 con Stripe',
    printCta: 'Guardar / Imprimir PDF',
    oneTimeBadge: 'Pago único · $9.90 USD · Acceso inmediato',
    gateTitle: 'Desbloquea las secciones 2–4 y la exportación PDF',
    gateSub: 'Negocia una mejor oferta internacional con cálculos fiscales 2026, pruebas de divisa ±10% y proyección patrimonial a 5 años.',
    f1: 'Sección 2: Matriz de contraoferta en 3 niveles (Actual / Equilibrio / +15%)',
    f2: 'Sección 3: Prueba de estrés cambiario ±10% y patrimonio compuesto a 1/3/5 años',
    f3: 'Sección 4: Auditoría de trampas fiscales y plan de primeros 90 días',
    f4: 'Exportación PDF limpia lista para imprimir o compartir',
    previewTag: 'Vista previa difuminada (incluida al desbloquear)',
    s1: '1. Veredicto ejecutivo y salario de equilibrio',
    s2: '2. Matriz de negociación y contraoferta',
    s3a: '3A. Prueba de estrés cambiario ±10%',
    s3b: '3B. Proyección patrimonial a 1 / 3 / 5 años (5% anual)',
    s4: '4. Auditoría fiscal y checklist de 90 días',
    unlockedBanner: '¡Desbloqueado! Tu informe PDF completo está listo.'
  },
  ko: {
    pageTitle: '해외 오퍼 협상 및 이주 전략 PDF 리포트',
    backLabel: '비교 계산기로 돌아가기',
    unlockCta: '전체 PDF 리포트 잠금 해제 · $9.90',
    payCta: 'Stripe로 즉시 결제 · $9.90',
    printCta: 'PDF 저장 / 인쇄',
    oneTimeBadge: '1회 결제 · $9.90 USD · 즉시 열람',
    gateTitle: '2~4섹션 및 고품질 PDF 내보내기 잠금 해제',
    gateSub: '2026년 공식 세율표, 환율 ±10% 스트레스 테스트, 5년 복리 자산 모델로 설득력 있는 연봉 협상을 준비하세요.',
    f1: '섹션 2: 3단계 카운터 오퍼 협상 매트릭스 (현재 제안 / 손익분기 / +15% 목표)',
    f2: '섹션 3: 환율 ±10% 변동성 테스트 및 1·3·5년 복리 순자산 시뮬레이션',
    f3: '섹션 4: 세금 함정 감사 및 이주 첫 90일 세무·금융 체크리스트',
    f4: '깔끔한 A4 인쇄용 PDF 즉시 저장',
    previewTag: '블러 미리보기 (전체 리포트에 포함)',
    s1: '1. 핵심 결론 및 손익분기 연봉 기준선',
    s2: '2. 3단계 오퍼 협상 및 역제안 매트릭스',
    s3a: '3A. 환율 ±10% 변동성 스트레스 테스트',
    s3b: '3B. 1 / 3 / 5년 복리 순자산 전망 (연 5% 수익 가정)',
    s4: '4. 세금 함정 감사 및 첫 90일 실행 계획',
    unlockedBanner: '결제가 확인되었습니다! 전체 리포트를 PDF로 저장하세요.'
  },
  zh: {
    pageTitle: '跨国谈薪与搬迁决策 PDF 高管报告',
    backLabel: '返回双城对比器',
    unlockCta: '解锁完整 PDF 谈薪报告 · $9.90',
    payCta: 'Stripe 支付解锁 · $9.90',
    printCta: '导出 / 打印完整 PDF',
    oneTimeBadge: '一次性买断 · $9.90 USD · 支付即刻解锁',
    gateTitle: '解锁第 2–4 节深度测算与干净 A4/Letter PDF 导出',
    gateSub: '用 2026 官方税表、±10% 汇率压力测试与 5 年复利净资产数据，帮你在跨国 Offer 谈薪中多争取 10%–15% 总包。',
    f1: '第 2 节：3 档反制谈薪矩阵（当前 Offer / 保本等效底线 / +15% 推荐还价锚点）',
    f2: '第 3 节：±10% 汇率波动压力测试 & 1/3/5 年 5% 复利净资产对比表',
    f3: '第 4 节：双城税制陷阱审计（如英国 62% 税崖 / 日本次年住民税）与落地 90 天清单',
    f4: '一键导出无广告、无导航栏的干净排版 PDF，可直接发给伴侣或作为谈薪依据',
    previewTag: '模糊预览 · 解锁后查看全部精确测算与 PDF 导出',
    s1: '1. 核心结论与等效保本年薪锚点',
    s2: '2. 3 档 Offer 反制谈薪矩阵',
    s3a: '3A. ±10% 汇率波动压力测试',
    s3b: '3B. 1 / 3 / 5 年复利净资产测算（按 5% 保守年化收益）',
    s4: '4. 税制陷阱审计与搬迁前 90 天执行清单',
    unlockedBanner: '支付已验证！完整高管报告已解锁，可直接导出 PDF。'
  }
}

const tCopy = computed(() => COPY[currentLocale.value])

useSeoMeta({
  title: () => tCopy.value.pageTitle,
  description: '4-section printable PDF report: 3-tier counter-offer matrix, ±10% FX stress test, 5-year net wealth compounding, and first-90-days relocation tax checklist.',
  robots: 'noindex, nofollow'
})

const fromSlug = ref(String(route.query.from || 'san-francisco'))
const toSlug = ref(String(route.query.to || 'tokyo'))

const fromCity = computed(() => getCityBySlug(fromSlug.value) || CITIES[0]!)
const toCity = computed(() => getCityBySlug(toSlug.value) || CITIES[22]!)

const fromSalary = ref(Number(route.query.fromSalary) || fromCity.value.defaultReferenceSalaryLocal)
const toSalary = ref(Number(route.query.toSalary) || toCity.value.defaultReferenceSalaryLocal)
const household = ref<HouseholdType>(
  (['single', 'couple', 'family'].includes(String(route.query.household))
    ? String(route.query.household)
    : 'single') as HouseholdType
)
const housing = ref<HousingType>(
  (['1br-center', '1br-suburb', '3br-family'].includes(String(route.query.housing))
    ? String(route.query.housing)
    : '1br-center') as HousingType
)
const fromExpat = ref(route.query.fromExpat === '1' || fromCity.value.jurisdictionId === 'sg')
const toExpat = ref(route.query.toExpat === '1' || toCity.value.jurisdictionId === 'sg')

const isPaid = ref(false)
const paidTier = ref<'single' | 'pass30d' | 'api_pro' | 'agency'>('single')
const activeSessionId = ref('')
const isUnlimited = ref(false)
const isWhiteLabel = ref(false)
const passExpiresAt = ref<string | null>(null)
const selectedTier = ref<'single' | 'pass30d' | 'agency'>('pass30d')
const verifying = ref(false)
const verifyRetryable = ref(false)
const checkoutLoading = ref(false)
const checkoutError = ref('')
const acceptedUkWaiver = ref(false)
const waiverWarning = ref(false)
const customerEmail = ref<string | null>(null)
const stripeNotReadyNotice = ref(false)
const agencyBrandName = ref('Your Agency')
const whiteLabelSnippet = computed(() =>
  `<iframe src="https://citynetpay.com/embed/compare?from=${fromCity.value.slug}&to=${toCity.value.slug}&whitelabel=1&brand=${encodeURIComponent(agencyBrandName.value || 'Compensation Calculator')}" width="100%" height="340" style="border:0;border-radius:16px;" loading="lazy"></iframe>`
)

function trackEvent(eventName: string, params: Record<string, unknown>) {
  if (typeof window === 'undefined') return
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag
  if (typeof gtag === 'function') {
    gtag('event', eventName, params)
  }
}

async function verifySessionWithRetry(sessionId: string, isFreshRedirect: boolean) {
  verifying.value = true
  verifyRetryable.value = false
  checkoutError.value = ''
  const attemptVerify = () => $fetch<{
    paid: boolean
    tier?: 'single' | 'pass30d' | 'api_pro' | 'agency'
    unlimited?: boolean
    whiteLabel?: boolean
    expiresAt?: string | null
    customerEmail?: string | null
    params?: Record<string, string>
  }>(`${config.public.workerApiUrl}/api/v1/checkout/verify`, {
    query: { session_id: sessionId }
  })

  try {
    let res = await attemptVerify()
    // Retry once after 2s on fresh Stripe redirect in case payment_status is still finalizing
    if (!res.paid && isFreshRedirect) {
      await new Promise(resolve => setTimeout(resolve, 2000))
      res = await attemptVerify()
    }
    if (res.paid) {
      isPaid.value = true
      activeSessionId.value = sessionId
      paidTier.value = res.tier || 'single'
      isUnlimited.value = Boolean(res.unlimited)
      isWhiteLabel.value = Boolean(res.whiteLabel)
      passExpiresAt.value = res.expiresAt || null
      customerEmail.value = res.customerEmail || null

      if (typeof window !== 'undefined') {
        if (res.unlimited) {
          window.localStorage.setItem('cnp_unlimited_session_id', sessionId)
        } else {
          window.localStorage.setItem('cnp_last_dossier_session_id', sessionId)
        }
      }
      if (isFreshRedirect) {
        if (res.params?.fromCitySlug) fromSlug.value = res.params.fromCitySlug
        if (res.params?.toCitySlug) toSlug.value = res.params.toCitySlug
        if (res.params?.fromGross) fromSalary.value = Number(res.params.fromGross)
        if (res.params?.toGross) toSalary.value = Number(res.params.toGross)
        if (res.params?.household && ['single', 'couple', 'family'].includes(res.params.household)) {
          household.value = res.params.household as HouseholdType
        }
        if (res.params?.housing && ['1br-center', '1br-suburb', '3br-family'].includes(res.params.housing)) {
          housing.value = res.params.housing as HousingType
        }
        fromExpat.value = res.params?.fromExpat === '1'
        toExpat.value = res.params?.toExpat === '1'

        const purchaseValue = paidTier.value === 'agency' ? 49 : paidTier.value === 'api_pro' ? 29 : paidTier.value === 'pass30d' ? 19.9 : 9.9
        trackEvent('purchase', {
          transaction_id: sessionId,
          value: purchaseValue,
          currency: 'USD',
          item_name: `${paidTier.value}:${fromSlug.value}-vs-${toSlug.value}`
        })
      }
    } else if (!isFreshRedirect && typeof window !== 'undefined') {
      if (window.localStorage.getItem('cnp_unlimited_session_id') === sessionId) {
        window.localStorage.removeItem('cnp_unlimited_session_id')
      }
      if (window.localStorage.getItem('cnp_last_dossier_session_id') === sessionId) {
        window.localStorage.removeItem('cnp_last_dossier_session_id')
      }
    } else if (isFreshRedirect) {
      verifyRetryable.value = true
      checkoutError.value = 'Payment is still finalizing with Stripe. Click "Retry Verification" below or contact contact@citynetpay.com with your receipt.'
    }
  } catch {
    if (isFreshRedirect) {
      verifyRetryable.value = true
      checkoutError.value = 'Network hiccup while verifying payment session. Click "Retry Verification" or contact contact@citynetpay.com.'
    }
  } finally {
    verifying.value = false
  }
}

onMounted(async () => {
  const querySessionId = typeof route.query.session_id === 'string' ? route.query.session_id : ''
  const savedUnlimitedId = typeof window !== 'undefined' ? (window.localStorage.getItem('cnp_unlimited_session_id') || '') : ''
  const savedSingleId = typeof window !== 'undefined' ? (window.localStorage.getItem('cnp_last_dossier_session_id') || '') : ''
  const sessionId = querySessionId || savedUnlimitedId || savedSingleId
  if (!sessionId) return
  await verifySessionWithRetry(sessionId, Boolean(querySessionId))
})

const result = computed(() =>
  compareCities({
    fromCitySlug: fromCity.value.slug,
    toCitySlug: toCity.value.slug,
    fromGrossAnnualLocal: fromSalary.value,
    toGrossAnnualLocal: toSalary.value,
    lifestyle: {
      household: household.value,
      housing: housing.value,
      includeChildcare: household.value === 'family'
    },
    fromTaxOptions: { expatTaxRegime: fromExpat.value },
    toTaxOptions: { expatTaxRegime: toExpat.value }
  })
)

const localizedVerdict = computed(() => buildLocalizedVerdict(result.value, currentLocale.value))

const negotiationTiers = computed(() => {
  const eq = result.value.equivalent.requiredGrossLocal
  const tiers = [
    { label: 'Current Target Offer', gross: toSalary.value },
    { label: 'Break-Even Savings Match', gross: eq },
    { label: 'Recommended Counter-Offer (+15%)', gross: Math.round((eq * 1.15) / 1000) * 1000 }
  ]
  return tiers.map(t => {
    const sim = compareCities({
      fromCitySlug: fromCity.value.slug,
      toCitySlug: toCity.value.slug,
      fromGrossAnnualLocal: fromSalary.value,
      toGrossAnnualLocal: t.gross,
      lifestyle: { household: household.value, housing: housing.value, includeChildcare: household.value === 'family' },
      fromTaxOptions: { expatTaxRegime: fromExpat.value },
      toTaxOptions: { expatTaxRegime: toExpat.value }
    })
    return {
      ...t,
      effectiveTax: `${(sim.to.tax.effectiveTaxRate * 100).toFixed(1)}%`,
      netMonthlyLocal: formatMoney(sim.to.tax.netMonthly, toCity.value.currency),
      monthlyDiffUsd: sim.monthlySavingsDiffUsd,
      fiveYearDiffUsd: sim.fiveYearSavingsDiffUsd
    }
  })
})

const toFxMetric = computed(() => getFxVolatilityMetric(toCity.value.currency))

const fxStressRows = computed(() => {
  const baseSavings = result.value.to.monthlySavingsUsd
  const fromSavings = result.value.from.monthlySavingsUsd
  const m = toFxMetric.value

  // Real 52-week ECB historical FX stress multipliers when target currency floats vs USD; fallback to ±10% for USD/AED peg
  const isFloating = Boolean(m && m.range52wPct >= 0.5 && m.latestRatePerUsd > 0)
  const weakMult = isFloating ? m!.latestRatePerUsd / m!.high52w : 0.9
  const strongMult = isFloating ? m!.latestRatePerUsd / m!.low52w : 1.1

  const scenarios = isFloating
    ? [
        { label: `52W Weakest ${toCity.value.currency} (${m!.high52w} / USD)`, mult: weakMult },
        { label: `Latest ECB Rate (${m!.latestRatePerUsd} / USD · ${m!.asOf})`, mult: 1.0 },
        { label: `52W Strongest ${toCity.value.currency} (${m!.low52w} / USD · Vol ${m!.annualizedVolPct}%)`, mult: strongMult }
      ]
    : [
        { label: `${toCity.value.currency} Stress -10% vs USD`, mult: 0.9 },
        { label: `Current Reference Rate (${result.value.fxDate})`, mult: 1.0 },
        { label: `${toCity.value.currency} Stress +10% vs USD`, mult: 1.1 }
      ]

  return scenarios.map(s => {
    const adjToMonthly = Math.round(baseSavings * s.mult)
    const diff = adjToMonthly - fromSavings
    return {
      label: s.label,
      toMonthlyUsd: formatMoney(adjToMonthly, 'USD'),
      monthlyDiff: `${diff >= 0 ? '+' : ''}${formatMoney(diff, 'USD')}/mo`,
      fiveYearDiff: `${diff >= 0 ? '+' : ''}${formatMoney(diff * 60, 'USD')}`
    }
  })
})

const wealthHorizonRows = computed(() => {
  const rMonthly = 0.05 / 12
  const fv = (pmt: number, years: number) => {
    if (pmt <= 0) return pmt * years * 12
    const n = years * 12
    return Math.round(pmt * ((Math.pow(1 + rMonthly, n) - 1) / rMonthly))
  }
  return [1, 3, 5].map(years => {
    const fVal = fv(result.value.from.monthlySavingsUsd, years)
    const tVal = fv(result.value.to.monthlySavingsUsd, years)
    return {
      years: `${years} Year${years > 1 ? 's' : ''}`,
      fromWealth: formatMoney(fVal, 'USD'),
      toWealth: formatMoney(tVal, 'USD'),
      delta: tVal - fVal
    }
  })
})

async function startStripeCheckout(tierOverride?: 'single' | 'pass30d' | 'agency') {
  const tier: 'single' | 'pass30d' | 'agency' = (typeof tierOverride === 'string' && ['single', 'pass30d', 'agency'].includes(tierOverride))
    ? tierOverride
    : selectedTier.value
  if (tier !== 'agency' && !acceptedUkWaiver.value) {
    waiverWarning.value = true
    if (typeof document !== 'undefined') {
      document.getElementById('dossier-consent-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    return
  }
  waiverWarning.value = false
  const priceValue = tier === 'agency' ? 49 : tier === 'pass30d' ? 19.9 : 9.9
  checkoutLoading.value = true
  checkoutError.value = ''
  stripeNotReadyNotice.value = false
  trackEvent('begin_checkout', {
    value: priceValue,
    currency: 'USD',
    tier,
    from_city: fromCity.value.slug,
    to_city: toCity.value.slug,
    locale: currentLocale.value
  })
  try {
    const res = await $fetch<{ configured?: boolean; url?: string; message?: string }>(
      `${config.public.workerApiUrl}/api/v1/checkout/dossier`,
      {
        method: 'POST',
        body: {
          tier,
          fromCitySlug: fromCity.value.slug,
          toCitySlug: toCity.value.slug,
          fromGrossAnnualLocal: fromSalary.value,
          toGrossAnnualLocal: toSalary.value,
          household: household.value,
          housing: housing.value,
          fromExpatRegime: fromExpat.value,
          toExpatRegime: toExpat.value,
          locale: currentLocale.value
        }
      }
    )
    if (res.configured && res.url) {
      window.location.href = res.url
      return
    }
    stripeNotReadyNotice.value = true
  } catch (err: any) {
    checkoutError.value = err?.data?.message || 'Unable to start checkout right now. Please try again shortly.'
  } finally {
    checkoutLoading.value = false
  }
}

function printPdf() {
  if (typeof window !== 'undefined') window.print()
}
</script>

<template>
  <div class="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8 dossier-root">
    <!-- Top Bar (Hidden on Print) -->
    <div class="flex flex-wrap items-center justify-between gap-4 print:hidden">
      <NuxtLink
        :to="localePath(`/compare/${fromCity.slug}-vs-${toCity.slug}`)"
        class="text-xs font-medium text-zinc-500 hover:text-emerald-600"
      >
        ← {{ tCopy.backLabel }} ({{ getCityName(fromCity, currentLocale) }} vs {{ getCityName(toCity, currentLocale) }})
      </NuxtLink>

      <div class="flex items-center gap-3">
        <UButton
          v-if="isPaid"
          color="emerald"
          icon="i-heroicons-printer"
          @click="printPdf"
        >
          {{ tCopy.printCta }}
        </UButton>
        <UButton
          v-else
          color="emerald"
          :loading="checkoutLoading"
          icon="i-heroicons-lock-open"
          @click="startStripeCheckout('single')"
        >
          {{ tCopy.unlockCta }}
        </UButton>
      </div>
    </div>

    <div v-if="verifying" class="rounded-2xl border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 p-5 text-sm text-emerald-800 dark:text-emerald-300">
      Verifying Stripe payment...
    </div>

    <div v-if="isPaid" class="rounded-2xl border border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-4 print:hidden">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="text-sm text-emerald-900 dark:text-emerald-200">
          <strong>{{ tCopy.unlockedBanner }}</strong>
          <span class="ml-2 px-2 py-0.5 rounded-full text-[11px] font-mono bg-emerald-600 text-white uppercase">{{ paidTier }}</span>
          <span v-if="customerEmail" class="ml-1 text-xs opacity-80">({{ customerEmail }})</span>
          <span v-if="passExpiresAt" class="ml-2 text-xs font-mono">Valid until {{ passExpiresAt.slice(0, 10) }}</span>
        </div>
        <UButton color="emerald" size="xs" icon="i-heroicons-printer" @click="printPdf">{{ tCopy.printCta }}</UButton>
      </div>

      <!-- Unlimited Pass / Agency Live Switcher (switch any of 30 cities & print unlimited PDFs) -->
      <div v-if="isUnlimited" class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-emerald-200 dark:border-emerald-800/60">
        <select v-model="fromSlug" class="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs">
          <option v-for="c in CITIES" :key="c.slug" :value="c.slug">{{ c.nameEn }} ({{ c.currency }})</option>
        </select>
        <input v-model.number="fromSalary" type="number" step="1000" class="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 font-mono text-xs">
        <select v-model="toSlug" class="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs">
          <option v-for="c in CITIES" :key="c.slug" :value="c.slug">{{ c.nameEn }} ({{ c.currency }})</option>
        </select>
        <input v-model.number="toSalary" type="number" step="1000" class="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 font-mono text-xs">
      </div>

      <!-- Agency White-Label Embed Code Generator -->
      <div v-if="isWhiteLabel" class="pt-3 border-t border-emerald-200 dark:border-emerald-800/60 space-y-2">
        <div class="text-xs font-semibold text-emerald-900 dark:text-emerald-200">Pro Agency White-Label Embed Code</div>
        <input v-model="agencyBrandName" type="text" placeholder="Your Agency Name" class="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1 text-xs w-64">
        <pre class="rounded-lg bg-zinc-950 text-emerald-300 p-2.5 text-[11px] overflow-x-auto font-mono">{{ whiteLabelSnippet }}</pre>
      </div>
    </div>

    <div v-if="checkoutError" class="rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 p-4 text-sm text-rose-700 dark:text-rose-300 flex flex-wrap items-center justify-between gap-3 print:hidden">
      <span>{{ checkoutError }}</span>
      <UButton
        v-if="verifyRetryable && typeof route.query.session_id === 'string'"
        color="rose"
        size="xs"
        @click="verifySessionWithRetry(String(route.query.session_id), true)"
      >
        Retry Verification
      </UButton>
    </div>

    <div v-if="stripeNotReadyNotice" class="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200 print:hidden">
      Stripe Checkout is currently unavailable on this environment. Contact <a href="mailto:contact@citynetpay.com" class="underline">contact@citynetpay.com</a>.
    </div>

    <!-- Section 1 (Always Visible Executive Preview) -->
    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-6">
      <div class="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <div class="space-y-1">
          <div class="text-xs font-mono uppercase tracking-wider text-emerald-600 font-semibold">
            CityNetPay Executive Relocation Dossier · 2026
          </div>
          <h1 class="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white">
            {{ getCityName(fromCity, currentLocale) }} vs {{ getCityName(toCity, currentLocale) }}
          </h1>
          <p class="text-xs text-zinc-500 font-mono">
            {{ formatMoney(fromSalary, fromCity.currency) }} vs {{ formatMoney(toSalary, toCity.currency) }} · {{ household }} · {{ housing }} · FX {{ result.fxDate }}
          </p>
        </div>
        <div class="text-right text-xs font-mono text-zinc-500">
          <div>citynetpay.com</div>
          <div>Deterministic 2026 Engine</div>
        </div>
      </div>

      <div class="space-y-2">
        <h2 class="text-base font-bold text-zinc-900 dark:text-white">{{ tCopy.s1 }}</h2>
        <p class="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
          {{ localizedVerdict }}
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-4 border border-zinc-200/70 dark:border-zinc-800">
          <div class="text-xs text-zinc-500">Monthly Net Savings Delta</div>
          <div class="text-xl font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {{ result.monthlySavingsDiffUsd >= 0 ? '+' : '' }}{{ formatMoney(result.monthlySavingsDiffUsd, 'USD') }}/mo
          </div>
        </div>
        <div class="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-4 border border-zinc-200/70 dark:border-zinc-800">
          <div class="text-xs text-zinc-500">Break-Even Offer ({{ getCityName(toCity, currentLocale) }})</div>
          <div class="text-xl font-mono font-bold text-zinc-900 dark:text-white mt-1">
            {{ formatMoney(result.equivalent.requiredGrossLocal, toCity.currency) }}
          </div>
        </div>
        <div class="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-4 border border-zinc-200/70 dark:border-zinc-800">
          <div class="text-xs text-zinc-500">Effective Tax Comparison</div>
          <div class="text-xl font-mono font-bold text-amber-600 dark:text-amber-400 mt-1">
            {{ (result.from.tax.effectiveTaxRate * 100).toFixed(1) }}% → {{ (result.to.tax.effectiveTaxRate * 100).toFixed(1) }}%
          </div>
        </div>
      </div>
    </section>

    <!-- High-Converting 3-Tier Paywall Gate + Blurred Preview (Shown Only When Not Paid) -->
    <template v-if="!isPaid">
      <section class="rounded-2xl border-2 border-emerald-500/60 bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/40 dark:from-emerald-950/30 dark:via-zinc-900 dark:to-zinc-950 p-6 sm:p-8 space-y-6 print:hidden">
        <div class="space-y-1">
          <span class="inline-block text-[11px] font-mono font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">
            {{ tCopy.oneTimeBadge }}
          </span>
          <h2 class="text-xl font-bold text-zinc-900 dark:text-white">
            {{ tCopy.gateTitle }}
          </h2>
          <p class="text-sm text-zinc-600 dark:text-zinc-400">
            {{ tCopy.gateSub }}
          </p>
        </div>

        <!-- Mandatory UK Consumer Contracts Regulations 2013 (Reg. 37) Digital Delivery Consent -->
        <div
          id="dossier-consent-box"
          class="rounded-xl border p-3.5 text-xs leading-relaxed transition-colors"
          :class="waiverWarning ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200' : 'border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 text-zinc-600 dark:text-zinc-400'"
        >
          <label class="flex items-start gap-2.5 cursor-pointer">
            <input
              v-model="acceptedUkWaiver"
              type="checkbox"
              class="mt-0.5 rounded border-zinc-400 text-emerald-600"
              @change="waiverWarning = false"
            >
            <span>
              I agree to the <NuxtLink :to="localePath('/terms')" class="underline text-emerald-700 dark:text-emerald-400">Terms of Use</NuxtLink> &amp; <NuxtLink :to="localePath('/privacy')" class="underline text-emerald-700 dark:text-emerald-400">Privacy Policy</NuxtLink>, request <strong>immediate digital delivery</strong>, and acknowledge that I waive my statutory 14-day cancellation right under <strong>UK Consumer Contracts Regulations 2013 (Reg. 37)</strong> once the digital report is unlocked (statutory defect rights under Consumer Rights Act 2015 remain unaffected).
            </span>
          </label>
          <p v-if="waiverWarning" class="mt-1.5 font-semibold text-rose-700 dark:text-rose-300">
            Please tick the digital-delivery consent box above before proceeding to Stripe Checkout.
          </p>
        </div>

        <!-- 3 Pricing Tiers: Single ($9.90) / 30-Day Unlimited Pass ($19.90) / Agency Pro ($49/mo) -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col justify-between gap-4">
            <div class="space-y-2">
              <div class="text-xs font-mono uppercase text-zinc-500">Single Report</div>
              <div class="text-2xl font-mono font-bold text-zinc-900 dark:text-white">$9.90 <span class="text-xs font-normal text-zinc-500">one-time</span></div>
              <p class="text-xs text-zinc-600 dark:text-zinc-400">Full 4-section PDF Dossier for {{ getCityName(fromCity, currentLocale) }} vs {{ getCityName(toCity, currentLocale) }}.</p>
            </div>
            <UButton color="gray" variant="solid" block :loading="checkoutLoading" @click="startStripeCheckout('single')">
              Buy Single · $9.90
            </UButton>
          </div>

          <div class="rounded-xl border-2 border-emerald-500 bg-white dark:bg-zinc-900 p-5 flex flex-col justify-between gap-4 shadow-sm relative">
            <span class="absolute -top-2.5 right-4 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-mono font-semibold uppercase">Best Value</span>
            <div class="space-y-2">
              <div class="text-xs font-mono uppercase text-emerald-600 font-semibold">30-Day Multi-Offer Pass</div>
              <div class="text-2xl font-mono font-bold text-zinc-900 dark:text-white">$19.90 <span class="text-xs font-normal text-zinc-500">one-time</span></div>
              <p class="text-xs text-zinc-600 dark:text-zinc-400">Weighing 2–3 competing offers? Switch ANY of 30 cities &amp; export unlimited PDFs for 30 days.</p>
            </div>
            <UButton color="emerald" block :loading="checkoutLoading" @click="startStripeCheckout('pass30d')">
              Get 30-Day Pass · $19.90
            </UButton>
          </div>

          <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col justify-between gap-4">
            <div class="space-y-2">
              <div class="text-xs font-mono uppercase text-indigo-600 dark:text-indigo-400 font-semibold">Pro Agency / Recruiter</div>
              <div class="text-2xl font-mono font-bold text-zinc-900 dark:text-white">$49 <span class="text-xs font-normal text-zinc-500">/ month</span></div>
              <p class="text-xs text-zinc-600 dark:text-zinc-400">Unlimited client PDF reports + White-Label Embed Widget with your agency branding. Cancel anytime.</p>
            </div>
            <UButton color="primary" variant="soft" block :loading="checkoutLoading" @click="startStripeCheckout('agency')">
              Start Agency Pro · $49/mo
            </UButton>
          </div>
        </div>

        <ul class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-zinc-700 dark:text-zinc-300 pt-2">
          <li class="flex items-start gap-2">
            <UIcon name="i-heroicons-check-circle" class="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span>{{ tCopy.f1 }}</span>
          </li>
          <li class="flex items-start gap-2">
            <UIcon name="i-heroicons-check-circle" class="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span>{{ tCopy.f2 }}</span>
          </li>
          <li class="flex items-start gap-2">
            <UIcon name="i-heroicons-check-circle" class="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span>{{ tCopy.f3 }}</span>
          </li>
          <li class="flex items-start gap-2">
            <UIcon name="i-heroicons-check-circle" class="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span>{{ tCopy.f4 }}</span>
          </li>
        </ul>
      </section>

      <!-- Visual Blurred Preview of Locked Section 2 (increases checkout conversion) -->
      <section class="relative rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 overflow-hidden select-none print:hidden">
        <div class="text-xs font-mono uppercase tracking-wider text-zinc-400 mb-3">{{ tCopy.previewTag }}</div>
        <h3 class="text-base font-bold text-zinc-900 dark:text-white mb-4">{{ tCopy.s2 }}</h3>
        <div class="blur-[5px] pointer-events-none opacity-75 space-y-3" aria-hidden="true">
          <div class="grid grid-cols-4 gap-3 text-xs font-mono border-b border-zinc-200 dark:border-zinc-800 pb-2 text-zinc-500">
            <span>Scenario</span><span>Target Gross</span><span>Monthly Delta</span><span>5-Year Impact</span>
          </div>
          <div class="grid grid-cols-4 gap-3 text-sm font-mono py-1.5">
            <span>Baseline Offer</span><span>•••,•••</span><span>+$•,•••/mo</span><span>+$••,•••</span>
          </div>
          <div class="grid grid-cols-4 gap-3 text-sm font-mono py-1.5">
            <span>Break-Even Floor</span><span>•••,•••</span><span>$0/mo</span><span>$0</span>
          </div>
          <div class="grid grid-cols-4 gap-3 text-sm font-mono py-1.5 text-emerald-600 font-semibold">
            <span>+15% Target Ask</span><span>•••,•••</span><span>+$•,•••/mo</span><span>+$•••,•••</span>
          </div>
        </div>
        <div class="absolute inset-0 bg-gradient-to-t from-white via-white/40 to-transparent dark:from-zinc-900 dark:via-zinc-900/40 flex items-end justify-center pb-6">
          <UButton color="emerald" :loading="checkoutLoading" icon="i-heroicons-lock-open" @click="startStripeCheckout('single')">
            {{ tCopy.payCta }}
          </UButton>
        </div>
      </section>
    </template>

    <!-- Paid Sections 2, 3 & 4 -->
    <template v-if="isPaid">
      <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-4">
        <h2 class="text-base font-bold text-zinc-900 dark:text-white">{{ tCopy.s2 }}</h2>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr class="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                <th class="py-2 pr-4">Scenario</th>
                <th class="py-2 px-3">Gross Offer ({{ toCity.currency }})</th>
                <th class="py-2 px-3">Effective Tax</th>
                <th class="py-2 px-3">Net Monthly</th>
                <th class="py-2 px-3">Monthly Savings Diff</th>
                <th class="py-2 pl-3">5-Year Impact</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800">
              <tr v-for="tier in negotiationTiers" :key="tier.label">
                <td class="py-2.5 pr-4 font-medium text-zinc-900 dark:text-white">{{ tier.label }}</td>
                <td class="py-2.5 px-3 font-mono font-semibold">{{ formatMoney(tier.gross, toCity.currency) }}</td>
                <td class="py-2.5 px-3 font-mono">{{ tier.effectiveTax }}</td>
                <td class="py-2.5 px-3 font-mono">{{ tier.netMonthlyLocal }}</td>
                <td class="py-2.5 px-3 font-mono">{{ tier.monthlyDiffUsd >= 0 ? '+' : '' }}{{ formatMoney(tier.monthlyDiffUsd, 'USD') }}/mo</td>
                <td class="py-2.5 pl-3 font-mono font-semibold">{{ tier.fiveYearDiffUsd >= 0 ? '+' : '' }}{{ formatMoney(tier.fiveYearDiffUsd, 'USD') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-6">
        <div class="space-y-3">
          <h2 class="text-base font-bold text-zinc-900 dark:text-white">{{ tCopy.s3a }}</h2>
          <table class="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr class="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                <th class="py-2 pr-4">FX Scenario</th>
                <th class="py-2 px-3">{{ toCity.nameEn }} Savings / Mo</th>
                <th class="py-2 px-3">Monthly Diff vs {{ fromCity.nameEn }}</th>
                <th class="py-2 pl-3">5-Year FX Impact</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800">
              <tr v-for="row in fxStressRows" :key="row.label">
                <td class="py-2.5 pr-4 font-medium">{{ row.label }}</td>
                <td class="py-2.5 px-3 font-mono">{{ row.toMonthlyUsd }}</td>
                <td class="py-2.5 px-3 font-mono">{{ row.monthlyDiff }}</td>
                <td class="py-2.5 pl-3 font-mono font-semibold">{{ row.fiveYearDiff }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
          <h2 class="text-base font-bold text-zinc-900 dark:text-white">{{ tCopy.s3b }}</h2>
          <table class="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr class="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                <th class="py-2 pr-4">Horizon</th>
                <th class="py-2 px-3">{{ fromCity.nameEn }} Net Wealth</th>
                <th class="py-2 px-3">{{ toCity.nameEn }} Net Wealth</th>
                <th class="py-2 pl-3">Compounded Advantage</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800">
              <tr v-for="row in wealthHorizonRows" :key="row.years">
                <td class="py-2.5 pr-4 font-medium">{{ row.years }}</td>
                <td class="py-2.5 px-3 font-mono">{{ row.fromWealth }}</td>
                <td class="py-2.5 px-3 font-mono">{{ row.toWealth }}</td>
                <td class="py-2.5 pl-3 font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                  {{ row.delta >= 0 ? '+' : '' }}{{ formatMoney(row.delta, 'USD') }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-4">
        <h2 class="text-base font-bold text-zinc-900 dark:text-white">{{ tCopy.s4 }}</h2>
        <div v-if="result.from.tax.warnings.length || result.to.tax.warnings.length" class="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-800 p-4 space-y-1.5 text-xs text-amber-900 dark:text-amber-200">
          <div class="font-semibold uppercase tracking-wider">Jurisdiction Tax Warnings</div>
          <ul class="list-disc pl-4 space-y-1">
            <li v-for="(w, i) in [...result.from.tax.warnings, ...result.to.tax.warnings]" :key="i">{{ w }}</li>
          </ul>
        </div>
        <ol class="list-decimal pl-5 space-y-2 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <li><strong>Negotiation Anchor:</strong> Request at least <strong>{{ formatMoney(result.equivalent.requiredGrossLocal, toCity.currency) }}</strong> gross in {{ toCity.nameEn }} (or ask for a relocation sign-on bonus covering 2–3 months of apartment deposit + flights).</li>
          <li><strong>Tax Residency Split-Year Timing:</strong> Confirm statutory residency cutoff dates (183-day rule, UK SRT, Japan Jan 1 Resident Tax cutoff, or US state domicile severance) before finalizing your start date.</li>
          <li><strong>Equity / RSU Sourcing:</strong> Verify with HR payroll how unvested RSUs or options are taxed across {{ fromCity.countryNameEn }} and {{ toCity.countryNameEn }} double-taxation treaties.</li>
          <li><strong>Day-1 Banking &amp; FX:</strong> Open a multi-currency account before transferring rent deposits from {{ fromCity.currency }} to {{ toCity.currency }} to avoid 3%–5% bank FX spreads.</li>
          <li><strong>Healthcare Gap Coverage:</strong> Confirm the exact effective date of employer or public health insurance in {{ toCity.nameEn }} and cover any waiting period with expat medical insurance.</li>
        </ol>
      </section>
    </template>
  </div>
</template>

<style scoped>
@media print {
  .dossier-root {
    max-width: 100% !important;
    padding: 0 !important;
  }
}
</style>
