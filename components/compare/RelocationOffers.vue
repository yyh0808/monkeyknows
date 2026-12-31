<script setup lang="ts">
import type { CityProfile } from '#shared/types/city'
import { getCityName, getCountryName, normalizeLocale, type SupportedLocale } from '#shared/i18n/catalog'

const props = defineProps<{
  fromCity: CityProfile
  toCity?: CityProfile
}>()

const { locale } = useI18n()
const config = useRuntimeConfig()
const currentLocale = computed(() => normalizeLocale(locale.value))

const targetCity = computed(() => props.toCity ?? props.fromCity)
const isCrossCurrency = computed(() => Boolean(props.toCity && props.fromCity.currency !== props.toCity.currency))
const currencyPair = computed(() =>
  props.toCity ? `${props.fromCity.currency} → ${props.toCity.currency}` : props.fromCity.currency
)

const fromName = computed(() => getCityName(props.fromCity, currentLocale.value))
const targetName = computed(() => getCityName(targetCity.value, currentLocale.value))
const targetCountry = computed(() => getCountryName(targetCity.value, currentLocale.value))

interface PartnerCard {
  id: 'wise' | 'safetywing' | 'airalo'
  badge: string
  title: string
  desc: string
  cta: string
  href: string
  icon: string
}

const COPY: Record<SupportedLocale, {
  headingCross: (from: string, to: string) => string
  headingSingle: (city: string) => string
  subCross: (pair: string) => string
  subSingle: (city: string) => string
  disclosure: string
  wiseBadge: string
  wiseTitleCross: (pair: string) => string
  wiseTitleSingle: (cur: string) => string
  wiseDescCross: (pair: string) => string
  wiseDescSingle: (city: string) => string
  wiseCta: string
  swBadge: string
  swTitle: (city: string) => string
  swDesc: (country: string) => string
  swCta: string
  esimBadge: string
  esimTitle: (country: string) => string
  esimDesc: (city: string) => string
  esimCta: string
}> = {
  en: {
    headingCross: (f, t) => `Relocating from ${f} to ${t}? Essential Setup Tools`,
    headingSingle: (c) => `Moving to ${c}? Expat Finance & Arrival Essentials`,
    subCross: (p) => `Avoid 3%–5% bank FX markups on ${p} transfers and cover healthcare & connectivity from day one.`,
    subSingle: (c) => `Trusted cross-border services used by international hires relocating to ${c}.`,
    disclosure: 'Partner disclosure: Some links below are affiliate links. CityNetPay may earn a commission at no extra cost to you.',
    wiseBadge: 'FX & Multi-Currency',
    wiseTitleCross: (p) => `Wise · Move Salary & Savings (${p})`,
    wiseTitleSingle: (cur) => `Wise · Hold & Convert ${cur} at Mid-Market FX`,
    wiseDescCross: (p) => `Send ${p} rent deposits and monthly savings at the real exchange rate instead of hidden 3%–5% bank wire spreads.`,
    wiseDescSingle: (c) => `Open local bank details in 10+ currencies before your local account in ${c} is approved.`,
    wiseCta: 'Check Live Wise Rate',
    swBadge: 'Expat Insurance',
    swTitle: (c) => `SafetyWing · Global Coverage for ${c}`,
    swDesc: (co) => `Flexible month-to-month medical coverage while waiting for local public healthcare or employer enrollment in ${co}.`,
    swCta: 'View Insurance Plans',
    esimBadge: 'Arrival Data',
    esimTitle: (co) => `Airalo · Instant ${co} eSIM`,
    esimDesc: (c) => `Land in ${c} connected immediately for maps, transit, and banking 2FA without carrier roaming charges.`,
    esimCta: 'Browse eSIM Plans'
  },
  ja: {
    headingCross: (f, t) => `${f}から${t}への移住・転職に役立つ実践ツール`,
    headingSingle: (c) => `${c}移住・駐在の準備に役立つ金融・通信サービス`,
    subCross: (p) => `${p}の海外送金手数料（銀行の3〜5%スプレッド）を抑え、渡航初日から医療保険と通信を確保しましょう。`,
    subSingle: (c) => `${c}へ赴任・移住する海外就職者に定番のクロスボーダーサービスです。`,
    disclosure: '広告・アフィリエイト表記：以下のリンクの一部は紹介リンクであり、利用者の追加費用なしでCityNetPayに報酬が入る場合があります。',
    wiseBadge: '海外送金・マルチ通貨',
    wiseTitleCross: (p) => `Wise｜${p} の給与・生活費送金`,
    wiseTitleSingle: (cur) => `Wise｜${cur}対応マルチカレンシー口座`,
    wiseDescCross: (p) => `${p}の敷金・生活費送金を銀行の隠れ為替コストなしのミッドマーケットレートで送金できます。`,
    wiseDescSingle: (c) => `${c}の現地銀行口座開設前から複数通貨の受取口座を準備できます。`,
    wiseCta: 'Wise為替レートを確認',
    swBadge: '海外医療保険',
    swTitle: (c) => `SafetyWing｜${c}滞在向け海外医療保険`,
    swDesc: (co) => `${co}の公的保険や勤務先保険が有効になるまでの空白期間を月額制でカバーできます。`,
    swCta: '保険プランを見る',
    esimBadge: '現地データ通信',
    esimTitle: (co) => `Airalo｜${co}到着後すぐ使えるeSIM`,
    esimDesc: (c) => `${c}到着直後から地図・配車・銀行SMS認証に使えるプリペイドeSIM。高額ローミングを回避。`,
    esimCta: 'eSIMプランを見る'
  },
  de: {
    headingCross: (f, t) => `Umzug von ${f} nach ${t}? Wichtige Expat-Tools`,
    headingSingle: (c) => `Umzug nach ${c}? Finanz- & Ankunfts-Essentials`,
    subCross: (p) => `Sparen Sie 3%–5% Bankgebühren bei ${p}-Überweisungen und sichern Sie Krankenversicherung & Mobilfunk ab Tag 1.`,
    subSingle: (c) => `Bewährte Dienste für internationale Fachkräfte beim Start in ${c}.`,
    disclosure: 'Partner-Hinweis: Einige Links sind Affiliate-Links. CityNetPay erhält ggf. eine Provision ohne Mehrkosten für Sie.',
    wiseBadge: 'Währungswechsel',
    wiseTitleCross: (p) => `Wise · Gehalt & Ersparnisse senden (${p})`,
    wiseTitleSingle: (cur) => `Wise · Multi-Währungskonto für ${cur}`,
    wiseDescCross: (p) => `Überweisen Sie ${p} für Kaution und Ersparnisse zum echten Wechselkurs statt versteckter Bankaufschläge.`,
    wiseDescSingle: (c) => `Nutzen Sie lokale Bankdaten in über 10 Währungen noch vor der Kontoeröffnung in ${c}.`,
    wiseCta: 'Wise-Kurs prüfen',
    swBadge: 'Expat-Versicherung',
    swTitle: (c) => `SafetyWing · Auslandskrankenschutz für ${c}`,
    swDesc: (co) => `Monatlich kündbarer Gesundheitsschutz bis zur regulären Anmeldung im Gesundheitssystem in ${co}.`,
    swCta: 'Tarife ansehen',
    esimBadge: 'Sofort-Daten',
    esimTitle: (co) => `Airalo · Sofort-eSIM für ${co}`,
    esimDesc: (c) => `Direkt nach der Landung in ${c} online für Karten, ÖPNV und Banking ohne Roaminggebühren.`,
    esimCta: 'eSIM-Tarife ansehen'
  },
  fr: {
    headingCross: (f, t) => `Déménagement de ${f} à ${t} ? Outils essentiels`,
    headingSingle: (c) => `Installation à ${c} ? Services clés pour expatriés`,
    subCross: (p) => `Évitez 3% à 5% de frais bancaires cachés sur ${p} et préparez assurance santé et eSIM dès votre arrivée.`,
    subSingle: (c) => `Services transfrontaliers utilisés par les expatriés s’installant à ${c}.`,
    disclosure: 'Transparence : Certains liens ci-dessous sont affiliés. CityNetPay peut percevoir une commission sans surcoût pour vous.',
    wiseBadge: 'Change & Multi-devises',
    wiseTitleCross: (p) => `Wise · Transférer vos fonds (${p})`,
    wiseTitleSingle: (cur) => `Wise · Compte multi-devises ${cur}`,
    wiseDescCross: (p) => `Convertissez ${p} pour votre caution ou épargne au taux réel du marché, sans marge bancaire cachée.`,
    wiseDescSingle: (c) => `Obtenez des coordonnées bancaires locales avant même d’ouvrir votre compte à ${c}.`,
    wiseCta: 'Voir le taux Wise',
    swBadge: 'Assurance Expat',
    swTitle: (c) => `SafetyWing · Couverture santé pour ${c}`,
    swDesc: (co) => `Assurance médicale flexible au mois en attendant votre affiliation locale en ${co}.`,
    swCta: 'Voir les garanties',
    esimBadge: 'Connexion immédiate',
    esimTitle: (co) => `Airalo · eSIM instantanée (${co})`,
    esimDesc: (c) => `Restez connecté dès l’aéroport à ${c} sans frais d’itinérance internationaux.`,
    esimCta: 'Voir les forfaits eSIM'
  },
  es: {
    headingCross: (f, t) => `¿Te mudas de ${f} a ${t}? Herramientas clave`,
    headingSingle: (c) => `¿Llegando a ${c}? Servicios esenciales para expatriados`,
    subCross: (p) => `Evita comisiones ocultas del 3%–5% al cambiar ${p} y asegura tu salud y conexión desde el primer día.`,
    subSingle: (c) => `Servicios transfronterizos recomendados para profesionales que se mudan a ${c}.`,
    disclosure: 'Divulgación: Algunos enlaces son de afiliado. CityNetPay puede recibir una comisión sin costo adicional para ti.',
    wiseBadge: 'Divisas y Transferencias',
    wiseTitleCross: (p) => `Wise · Enviar ahorros y fianza (${p})`,
    wiseTitleSingle: (cur) => `Wise · Cuenta multidivisa en ${cur}`,
    wiseDescCross: (p) => `Transfiere ${p} al tipo de cambio real del mercado en lugar de pagar márgenes bancarios ocultos.`,
    wiseDescSingle: (c) => `Recibe y paga en más de 10 divisas antes de abrir tu cuenta bancaria local en ${c}.`,
    wiseCta: 'Ver tasa en Wise',
    swBadge: 'Seguro Expat',
    swTitle: (c) => `SafetyWing · Seguro médico para ${c}`,
    swDesc: (co) => `Cobertura médica mensual flexible mientras tramitas tu seguro local o residencia en ${co}.`,
    swCta: 'Ver planes médicos',
    esimBadge: 'Datos al llegar',
    esimTitle: (co) => `Airalo · eSIM instantánea para ${co}`,
    esimDesc: (c) => `Aterriza en ${c} con datos móviles inmediatos para mapas y transporte sin cargos de roaming.`,
    esimCta: 'Ver planes eSIM'
  },
  ko: {
    headingCross: (f, t) => `${f} → ${t} 이주·이직 필수 준비 도구`,
    headingSingle: (c) => `${c} 이주·주재원 필수 금융 및 통신 서비스`,
    subCross: (p) => `${p} 해외 송금 시 은행 환전 수수료(3~5%)를 아끼고 입국 첫날부터 보험과 데이터를 준비하세요.`,
    subSingle: (c) => `${c}로 이주하는 글로벌 직장인들이 가장 많이 사용하는 필수 서비스입니다.`,
    disclosure: '제휴 안내: 아래 일부 링크는 제휴 링크이며, 사용자 추가 비용 없이 CityNetPay에 수수료가 지급될 수 있습니다.',
    wiseBadge: '해외 송금 · 외화 계좌',
    wiseTitleCross: (p) => `Wise · ${p} 급여·보증금 송금`,
    wiseTitleSingle: (cur) => `Wise · ${cur} 멀티통화 계좌`,
    wiseDescCross: (p) => `은행의 숨겨진 환율 스프레드 없이 실시간 기준 환율로 ${p}를 저렴하게 송금하세요.`,
    wiseDescSingle: (c) => `${c} 현지 은행 계좌 개설 전부터 10개 이상 통화 계좌번호를 미리 발급받을 수 있습니다.`,
    wiseCta: 'Wise 실시간 환율 보기',
    swBadge: '해외 의료보험',
    swTitle: (c) => `SafetyWing · ${c} 체류자 의료보험`,
    swDesc: (co) => `${co} 현지 공보험 또는 회사 보험 가입 전 공백기를 월 구독형으로 간편하게 보장받으세요.`,
    swCta: '보험 플랜 확인',
    esimBadge: '입국 즉시 데이터',
    esimTitle: (co) => `Airalo · ${co} 전용 eSIM`,
    esimDesc: (c) => `${c} 공항 도착 즉시 로밍 요금 걱정 없이 지도·교통·뱅킹 인증 데이터를 사용하세요.`,
    esimCta: 'eSIM 요금제 보기'
  },
  zh: {
    headingCross: (f, t) => `计划从${f}搬迁至${t}？跨境必备效率工具`,
    headingSingle: (c) => `准备赴${c}工作定居？外派金融与落地清单`,
    subCross: (p) => `避开传统银行 ${p} 跨境电汇 3%–5% 隐形汇损，并在落地第一天配齐医疗保险与流量卡。`,
    subSingle: (c) => `跨国求职者与数字游民前往${c}时最常用的合规跨境服务。`,
    disclosure: '合作披露：下方部分链接为联盟推广链接，通过链接访问不会增加您的任何费用，CityNetPay 可能获得少量返佣以维持免费数据更新。',
    wiseBadge: '跨境换汇 · 多币种账户',
    wiseTitleCross: (p) => `Wise · 低汇损转账 (${p})`,
    wiseTitleSingle: (cur) => `Wise · ${cur} 多币种收款账户`,
    wiseDescCross: (p) => `支付租房押金或结汇储蓄时，按真实中间价汇率兑换 ${p}，避开传统银行高额电汇点差。`,
    wiseDescSingle: (c) => `在${c}本地银行开户前，提前开通 10+ 种主流货币本地收款账户。`,
    wiseCta: '查看 Wise 实时汇率',
    swBadge: '海外医疗保险',
    swTitle: (c) => `SafetyWing · ${c}外派/游民医疗险`,
    swDesc: (co) => `按月订阅的全球医疗保障，无缝衔接抵达${co}后尚未生效的当地医保或雇主商保空窗期。`,
    swCta: '查看保障方案',
    esimBadge: '落地即用流量',
    esimTitle: (co) => `Airalo · ${co}高速 eSIM 流量卡`,
    esimDesc: (c) => `抵达${c}机场开机即连网，导航、打车、接收银行验证码无需昂贵国际漫游费。`,
    esimCta: '浏览 eSIM 套餐'
  }
}

const tCopy = computed(() => COPY[currentLocale.value])

const cards = computed<PartnerCard[]>(() => [
  {
    id: 'wise',
    badge: tCopy.value.wiseBadge,
    title: isCrossCurrency.value
      ? tCopy.value.wiseTitleCross(currencyPair.value)
      : tCopy.value.wiseTitleSingle(targetCity.value.currency),
    desc: isCrossCurrency.value
      ? tCopy.value.wiseDescCross(currencyPair.value)
      : tCopy.value.wiseDescSingle(targetName.value),
    cta: tCopy.value.wiseCta,
    href: config.public.affiliateWiseUrl,
    icon: 'i-heroicons-banknotes'
  },
  {
    id: 'safetywing',
    badge: tCopy.value.swBadge,
    title: tCopy.value.swTitle(targetName.value),
    desc: tCopy.value.swDesc(targetCountry.value),
    cta: tCopy.value.swCta,
    href: config.public.affiliateSafetyWingUrl,
    icon: 'i-heroicons-shield-check'
  },
  {
    id: 'airalo',
    badge: tCopy.value.esimBadge,
    title: tCopy.value.esimTitle(targetCountry.value),
    desc: tCopy.value.esimDesc(targetName.value),
    cta: tCopy.value.esimCta,
    href: config.public.affiliateAiraloUrl,
    icon: 'i-heroicons-signal'
  }
])

function trackOutbound(partnerId: string) {
  if (typeof window === 'undefined') return
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag
  if (typeof gtag === 'function') {
    gtag('event', 'affiliate_click', {
      partner: partnerId,
      from_city: props.fromCity.slug,
      to_city: props.toCity?.slug || props.fromCity.slug,
      currency_pair: currencyPair.value,
      locale: currentLocale.value
    })
  }
}
</script>

<template>
  <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-gradient-to-br from-emerald-50/40 via-white to-zinc-50 dark:from-emerald-950/20 dark:via-zinc-900 dark:to-zinc-950 p-6 sm:p-8 space-y-6">
    <div class="space-y-1.5">
      <h2 class="text-lg sm:text-xl font-bold text-zinc-900 dark:text-white">
        {{ toCity ? tCopy.headingCross(fromName, targetName) : tCopy.headingSingle(fromName) }}
      </h2>
      <p class="text-sm text-zinc-600 dark:text-zinc-400">
        {{ isCrossCurrency ? tCopy.subCross(currencyPair) : tCopy.subSingle(targetName) }}
      </p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <a
        v-for="card in cards"
        :key="card.id"
        :href="card.href"
        target="_blank"
        rel="sponsored noopener noreferrer"
        class="group rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col justify-between gap-4 hover:border-emerald-500 hover:shadow-sm transition-all"
        @click="trackOutbound(card.id)"
      >
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <UIcon :name="card.icon" class="w-3.5 h-3.5" />
              {{ card.badge }}
            </span>
            <UIcon name="i-heroicons-arrow-top-right-on-square" class="w-4 h-4 text-zinc-400 group-hover:text-emerald-600 transition-colors" />
          </div>
          <h3 class="font-semibold text-sm text-zinc-900 dark:text-white leading-snug">
            {{ card.title }}
          </h3>
          <p class="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {{ card.desc }}
          </p>
        </div>

        <div class="text-xs font-semibold text-emerald-700 dark:text-emerald-400 group-hover:underline">
          {{ card.cta }} →
        </div>
      </a>
    </div>

    <p class="text-[11px] text-zinc-500 dark:text-zinc-500 leading-relaxed">
      {{ tCopy.disclosure }}
    </p>
  </section>
</template>
