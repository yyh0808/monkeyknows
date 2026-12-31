import type { CityProfile } from '../types/city'
import type { CityFinancialSnapshot, ComparisonResult, EquivalentSalaryResult } from '../types/compare'

export type SupportedLocale = 'en' | 'ja' | 'de' | 'fr' | 'es' | 'ko' | 'zh'
export const SUPPORTED_LOCALES: SupportedLocale[] = ['en', 'ja', 'de', 'fr', 'es', 'ko', 'zh']

export function normalizeLocale(locale?: string): SupportedLocale {
  const code = (locale || 'en').toLowerCase().slice(0, 2)
  return (SUPPORTED_LOCALES.includes(code as SupportedLocale) ? code : 'en') as SupportedLocale
}

const CITY_NAMES: Record<string, Record<SupportedLocale, string>> = {
  'san-francisco': { en: 'San Francisco', ja: 'サンフランシスコ', de: 'San Francisco', fr: 'San Francisco', es: 'San Francisco', ko: '샌프란시스코', zh: '旧金山' },
  'new-york': { en: 'New York', ja: 'ニューヨーク', de: 'New York', fr: 'New York', es: 'Nueva York', ko: '뉴욕', zh: '纽约' },
  seattle: { en: 'Seattle', ja: 'シアトル', de: 'Seattle', fr: 'Seattle', es: 'Seattle', ko: '시애틀', zh: '西雅图' },
  austin: { en: 'Austin', ja: 'オースティン', de: 'Austin', fr: 'Austin', es: 'Austin', ko: '오스틴', zh: '奥斯汀' },
  'los-angeles': { en: 'Los Angeles', ja: 'ロサンゼルス', de: 'Los Angeles', fr: 'Los Angeles', es: 'Los Ángeles', ko: '로스앤젤레스', zh: '洛杉矶' },
  miami: { en: 'Miami', ja: 'マイアミ', de: 'Miami', fr: 'Miami', es: 'Miami', ko: '마이애미', zh: '迈阿密' },
  boston: { en: 'Boston', ja: 'ボストン', de: 'Boston', fr: 'Boston', es: 'Boston', ko: '보스턴', zh: '波士顿' },
  chicago: { en: 'Chicago', ja: 'シカゴ', de: 'Chicago', fr: 'Chicago', es: 'Chicago', ko: '시카고', zh: '芝加哥' },
  toronto: { en: 'Toronto', ja: 'トロント', de: 'Toronto', fr: 'Toronto', es: 'Toronto', ko: '토론토', zh: '多伦多' },
  vancouver: { en: 'Vancouver', ja: 'バンクーバー', de: 'Vancouver', fr: 'Vancouver', es: 'Vancouver', ko: '밴쿠버', zh: '温哥华' },
  london: { en: 'London', ja: 'ロンドン', de: 'London', fr: 'Londres', es: 'Londres', ko: '런던', zh: '伦敦' },
  berlin: { en: 'Berlin', ja: 'ベルリン', de: 'Berlin', fr: 'Berlin', es: 'Berlín', ko: '베를린', zh: '柏林' },
  munich: { en: 'Munich', ja: 'ミュンヘン', de: 'München', fr: 'Munich', es: 'Múnich', ko: '뮌헨', zh: '慕尼黑' },
  amsterdam: { en: 'Amsterdam', ja: 'アムステルダム', de: 'Amsterdam', fr: 'Amsterdam', es: 'Ámsterdam', ko: '암스테르담', zh: '阿姆斯特丹' },
  zurich: { en: 'Zurich', ja: 'チューリッヒ', de: 'Zürich', fr: 'Zurich', es: 'Zúrich', ko: '취리히', zh: '苏黎世' },
  madrid: { en: 'Madrid', ja: 'マドリード', de: 'Madrid', fr: 'Madrid', es: 'Madrid', ko: '마드리드', zh: '马德里' },
  barcelona: { en: 'Barcelona', ja: 'バルセロナ', de: 'Barcelona', fr: 'Barcelone', es: 'Barcelona', ko: '바르셀로나', zh: '巴塞罗那' },
  paris: { en: 'Paris', ja: 'パリ', de: 'Paris', fr: 'Paris', es: 'París', ko: '파리', zh: '巴黎' },
  dublin: { en: 'Dublin', ja: 'ダブリン', de: 'Dublin', fr: 'Dublin', es: 'Dublín', ko: '더블린', zh: '都柏林' },
  lisbon: { en: 'Lisbon', ja: 'リスボン', de: 'Lissabon', fr: 'Lisbonne', es: 'Lisboa', ko: '리스본', zh: '里斯本' },
  dubai: { en: 'Dubai', ja: 'ドバイ', de: 'Dubai', fr: 'Dubaï', es: 'Dubái', ko: '두바이', zh: '迪拜' },
  singapore: { en: 'Singapore', ja: 'シンガポール', de: 'Singapur', fr: 'Singapour', es: 'Singapur', ko: '싱가포르', zh: '新加坡' },
  tokyo: { en: 'Tokyo', ja: '東京', de: 'Tokio', fr: 'Tokyo', es: 'Tokio', ko: '도쿄', zh: '东京' },
  osaka: { en: 'Osaka', ja: '大阪', de: 'Osaka', fr: 'Osaka', es: 'Osaka', ko: '오사카', zh: '大阪' },
  seoul: { en: 'Seoul', ja: 'ソウル', de: 'Seoul', fr: 'Séoul', es: 'Seúl', ko: '서울', zh: '首尔' },
  sydney: { en: 'Sydney', ja: 'シドニー', de: 'Sydney', fr: 'Sydney', es: 'Sídney', ko: '시드니', zh: '悉尼' },
  melbourne: { en: 'Melbourne', ja: 'メルボルン', de: 'Melbourne', fr: 'Melbourne', es: 'Melbourne', ko: '멜버른', zh: '墨尔本' },
  shanghai: { en: 'Shanghai', ja: '上海', de: 'Shanghai', fr: 'Shanghai', es: 'Shanghái', ko: '상하이', zh: '上海' },
  shenzhen: { en: 'Shenzhen', ja: '深セン', de: 'Shenzhen', fr: 'Shenzhen', es: 'Shenzhen', ko: '선전', zh: '深圳' },
  'hong-kong': { en: 'Hong Kong', ja: '香港', de: 'Hongkong', fr: 'Hong Kong', es: 'Hong Kong', ko: '홍콩', zh: '香港' }
}

const COUNTRY_NAMES: Record<string, Record<SupportedLocale, string>> = {
  US: { en: 'United States', ja: 'アメリカ', de: 'USA', fr: 'États-Unis', es: 'Estados Unidos', ko: '미국', zh: '美国' },
  CA: { en: 'Canada', ja: 'カナダ', de: 'Kanada', fr: 'Canada', es: 'Canadá', ko: '캐나다', zh: '加拿大' },
  GB: { en: 'United Kingdom', ja: 'イギリス', de: 'Vereinigtes Königreich', fr: 'Royaume-Uni', es: 'Reino Unido', ko: '영국', zh: '英国' },
  DE: { en: 'Germany', ja: 'ドイツ', de: 'Deutschland', fr: 'Allemagne', es: 'Alemania', ko: '독일', zh: '德国' },
  NL: { en: 'Netherlands', ja: 'オランダ', de: 'Niederlande', fr: 'Pays-Bas', es: 'Países Bajos', ko: '네덜란드', zh: '荷兰' },
  CH: { en: 'Switzerland', ja: 'スイス', de: 'Schweiz', fr: 'Suisse', es: 'Suiza', ko: '스위스', zh: '瑞士' },
  ES: { en: 'Spain', ja: 'スペイン', de: 'Spanien', fr: 'Espagne', es: 'España', ko: '스페인', zh: '西班牙' },
  FR: { en: 'France', ja: 'フランス', de: 'Frankreich', fr: 'France', es: 'Francia', ko: '프랑스', zh: '法国' },
  IE: { en: 'Ireland', ja: 'アイルランド', de: 'Irland', fr: 'Irlande', es: 'Irlanda', ko: '아일랜드', zh: '爱尔兰' },
  PT: { en: 'Portugal', ja: 'ポルトガル', de: 'Portugal', fr: 'Portugal', es: 'Portugal', ko: '포르투갈', zh: '葡萄牙' },
  AE: { en: 'UAE', ja: 'アラブ首長国連邦', de: 'VAE', fr: 'Émirats arabes unis', es: 'Emiratos Árabes', ko: '아랍에미리트', zh: '阿联酋' },
  SG: { en: 'Singapore', ja: 'シンガポール', de: 'Singapur', fr: 'Singapour', es: 'Singapur', ko: '싱가포르', zh: '新加坡' },
  JP: { en: 'Japan', ja: '日本', de: 'Japan', fr: 'Japon', es: 'Japón', ko: '일본', zh: '日本' },
  KR: { en: 'South Korea', ja: '韓国', de: 'Südkorea', fr: 'Corée du Sud', es: 'Corea del Sur', ko: '대한민국', zh: '韩国' },
  AU: { en: 'Australia', ja: 'オーストラリア', de: 'Australien', fr: 'Australie', es: 'Australia', ko: '호주', zh: '澳大利亚' },
  CN: { en: 'China', ja: '中国', de: 'China', fr: 'Chine', es: 'China', ko: '중국', zh: '中国' },
  HK: { en: 'Hong Kong', ja: '香港', de: 'Hongkong', fr: 'Hong Kong', es: 'Hong Kong', ko: '홍콩', zh: '中国香港' }
}

export function getCityName(city: CityProfile, locale?: string): string {
  const l = normalizeLocale(locale)
  return CITY_NAMES[city.slug]?.[l] ?? city.nameEn
}

export function getCountryName(city: CityProfile, locale?: string): string {
  const l = normalizeLocale(locale)
  return COUNTRY_NAMES[city.countryCode]?.[l] ?? city.countryNameEn
}

function fmt(amount: number, currency: string): string {
  const symbols: Record<string, string> = {
    USD: '$', CAD: 'CA$', GBP: '£', EUR: '€', CHF: 'CHF ',
    AED: 'AED ', SGD: 'S$', JPY: '¥', KRW: '₩', AUD: 'A$', CNY: '¥', HKD: 'HK$'
  }
  const sym = symbols[currency] ?? `${currency} `
  return `${amount < 0 ? '-' : ''}${sym}${Math.round(Math.abs(amount)).toLocaleString('en-US')}`
}

export function buildLocalizedVerdict(result: ComparisonResult, locale?: string): string {
  const l = normalizeLocale(locale)
  if (l === 'en') return result.verdictEn
  if (l === 'zh') return result.verdictZh

  const fromName = getCityName(result.from.city, l)
  const toName = getCityName(result.to.city, l)
  const fromGross = fmt(result.from.tax.grossAnnual, result.from.city.currency)
  const toGross = fmt(result.to.tax.grossAnnual, result.to.city.currency)
  const eqGross = fmt(result.equivalent.requiredGrossLocal, result.to.city.currency)
  const diffMo = fmt(Math.abs(result.monthlySavingsDiffUsd), 'USD')
  const diff5y = fmt(Math.abs(result.fiveYearSavingsDiffUsd), 'USD')
  const fromTax = (result.from.tax.effectiveTaxRate * 100).toFixed(1)
  const toTax = (result.to.tax.effectiveTaxRate * 100).toFixed(1)
  const winName = result.winner === 'to' ? toName : fromName

  switch (l) {
    case 'ja':
      if (result.winner === 'tie') {
        return `ほぼ同等の貯蓄水準：${toName}の額面${toGross}（実効税率${toTax}%）と${fromName}の${fromGross}（実効税率${fromTax}%）は月間の実質貯蓄額がほぼ同じです。${toName}での同等年収目安は${eqGross}です。`
      }
      return `${winName}が毎月 ${diffMo}（5年間で ${diff5y}）有利：${fromName}の${fromGross}（税率${fromTax}%）と${toName}の${toGross}（税率${toTax}%）を税引後・家賃生活費控除後で比較した結果です。${toName}で同等の貯蓄を維持する損益分岐年収は ${eqGross} です。`

    case 'de':
      if (result.winner === 'tie') {
        return `Finanzielles Gleichgewicht: ${toGross} in ${toName} (${toTax}% Abgaben) entspricht bei der monatlichen Sparquote nahezu ${fromGross} in ${fromName} (${fromTax}% Abgaben). Das äquivalente Bruttogehalt in ${toName} liegt bei ${eqGross}/Jahr.`
      }
      return `${winName} liegt um ${diffMo}/Monat (${diff5y} in 5 Jahren) vorn: Im Netto- und Lebenshaltungskosten-Vergleich zwischen ${fromGross} in ${fromName} (${fromTax}% Abgaben) und ${toGross} in ${toName} (${toTax}% Abgaben). Für gleiche Ersparnisse in ${toName} benötigen Sie ${eqGross} brutto/Jahr.`

    case 'fr':
      if (result.winner === 'tie') {
        return `Équilibre financier : ${toGross} à ${toName} (${toTax}% de prélèvements) offre une capacité d'épargne quasi identique à ${fromGross} à ${fromName} (${fromTax}%). Le salaire brut équivalent à ${toName} est de ${eqGross}/an.`
      }
      return `${winName} vous fait épargner ${diffMo}/mois en plus (${diff5y} sur 5 ans) : en comparant ${fromGross} à ${fromName} (${fromTax}% d'impôts/cotisations) et ${toGross} à ${toName} (${toTax}%). Pour égaler votre épargne actuelle à ${toName}, visez ${eqGross} brut/an.`

    case 'es':
      if (result.winner === 'tie') {
        return `Empate financiero: ${toGross} en ${toName} (${toTax}% impuestos) deja prácticamente el mismo ahorro mensual que ${fromGross} en ${fromName} (${fromTax}%). El salario bruto equivalente en ${toName} es de ${eqGross}/año.`
      }
      return `${winName} te permite ahorrar ${diffMo}/mes más (${diff5y} en 5 años): comparando ${fromGross} en ${fromName} (${fromTax}% impuestos) frente a ${toGross} en ${toName} (${toTax}%). Para igualar tu ahorro en ${toName} necesitas ${eqGross} brutos/año.`

    case 'ko':
      if (result.winner === 'tie') {
        return `재무적으로 거의 동일: ${toName} 연봉 ${toGross}(실효세율 ${toTax}%)와 ${fromName} 연봉 ${fromGross}(실효세율 ${fromTax}%)의 월간 순저축액이 비슷합니다. ${toName} 기준 동일 저축 유지 연봉은 ${eqGross}입니다.`
      }
      return `${winName}이(가) 매월 ${diffMo}(5년 누적 ${diff5y}) 더 유리합니다: ${fromName} ${fromGross}(세율 ${fromTax}%)와 ${toName} ${toGross}(세율 ${toTax}%)의 세후 실수령액 및 주거·생활비 비교 결과입니다. ${toName}에서 동일 저축을 위한 기준 연봉은 ${eqGross}입니다.`

    default:
      return result.verdictEn
  }
}

export interface LocalizedFaq {
  q: string
  a: string
}

export function buildLocalizedPairFaqs(
  from: CityFinancialSnapshot,
  to: CityFinancialSnapshot,
  equivalent: EquivalentSalaryResult,
  locale?: string
): LocalizedFaq[] {
  const l = normalizeLocale(locale)
  const fName = getCityName(from.city, l)
  const tName = getCityName(to.city, l)
  const fGross = fmt(from.tax.grossAnnual, from.city.currency)
  const eqGross = fmt(equivalent.requiredGrossLocal, to.city.currency)
  const fTax = (from.tax.effectiveTaxRate * 100).toFixed(1)
  const tTax = (to.tax.effectiveTaxRate * 100).toFixed(1)
  const fRent = fmt(from.expenses.rent, from.city.currency)
  const tRent = fmt(to.expenses.rent, to.city.currency)

  const map: Record<SupportedLocale, LocalizedFaq[]> = {
    en: [
      {
        q: `What salary in ${tName} is equivalent to ${fGross} in ${fName}?`,
        a: `After income taxes, mandatory social security, and housing/living expenses, you need approximately ${eqGross} gross per year in ${tName} to match the monthly USD savings of ${fGross} in ${fName}.`
      },
      {
        q: `How do taxes compare between ${fName} and ${tName}?`,
        a: `At the current inputs, combined effective tax and social contributions are ${fTax}% in ${fName} versus ${tTax}% in ${tName} (based on ${from.tax.sourceName} and ${to.tax.sourceName}).`
      },
      {
        q: `How much does monthly rent differ between ${fName} and ${tName}?`,
        a: `Benchmark monthly rent for the selected housing tier is ${fRent} in ${fName} compared to ${tRent} in ${tName}. Use the rent sliders above to plug in your actual neighborhood quote.`
      },
      {
        q: `Are CityNetPay tax and cost-of-living figures reliable?`,
        a: `Yes—every tax rule is deterministically coded from published 2025/2026 official tax schedules, and living benchmarks come from World Bank ICP, OECD, Eurostat, and US BEA rather than unverified crowdsourcing.`
      }
    ],
    ja: [
      {
        q: `${fName}の年収${fGross}は、${tName}ではいくらに相当しますか？`,
        a: `所得税・住民税・社会保険料および家賃・生活費を差し引いた実質貯蓄ベースで、${tName}では額面 約${eqGross}/年 が同等の水準になります。`
      },
      {
        q: `${fName}と${tName}の税金・社会保険料の違いは？`,
        a: `現在の試算条件では、実効税率（社会保険料込み）は${fName}が${fTax}%、${tName}が${tTax}%です（出典：${from.tax.sourceName} / ${to.tax.sourceName}）。`
      },
      {
        q: `${fName}と${tName}の家賃相場はどれくらい違いますか？`,
        a: `選択中の住居タイプでは、${fName}の基準家賃が月額${fRent}、${tName}が月額${tRent}です。上のスライダーで実際の家賃に合わせて即時調整できます。`
      },
      {
        q: `CityNetPay のデータ出典はどこですか？`,
        a: `2025/2026年度の各国税務当局の公式税率表と、世界銀行ICP・OECD・Eurostat・米国BEAなどの公的統計データに基づいて算出しています。`
      }
    ],
    de: [
      {
        q: `Welches Gehalt in ${tName} entspricht ${fGross} in ${fName}?`,
        a: `Nach Einkommensteuer, Sozialabgaben sowie Miete und Lebenshaltungskosten benötigen Sie rund ${eqGross} brutto pro Jahr in ${tName}, um dieselbe monatliche Sparleistung wie mit ${fGross} in ${fName} zu erreichen.`
      },
      {
        q: `Wie unterscheiden sich Steuern und Abgaben zwischen ${fName} und ${tName}?`,
        a: `Die kombinierte effektive Steuer- und Sozialabgabenquote beträgt im aktuellen Szenario ${fTax}% in ${fName} gegenüber ${tTax}% in ${tName} (${from.tax.sourceName}; ${to.tax.sourceName}).`
      },
      {
        q: `Wie hoch ist der Mietunterschied zwischen ${fName} und ${tName}?`,
        a: `Die Referenzmiete liegt bei ${fRent}/Monat in ${fName} im Vergleich zu ${tRent}/Monat in ${tName}. Mit den Schiebereglern oben können Sie Ihre reale Miete exakt anpassen.`
      },
      {
        q: `Woher stammen die Daten von CityNetPay?`,
        a: `Alle Steuertabellen basieren auf offiziellen 2025/2026-Tarifen der Finanzbehörden; Lebenshaltungskosten stammen aus World Bank ICP, OECD, Eurostat und US BEA.`
      }
    ],
    fr: [
      {
        q: `Quel salaire à ${tName} équivaut à ${fGross} à ${fName} ?`,
        a: `Après impôts sur le revenu, cotisations sociales et coût du logement, il faut environ ${eqGross} brut par an à ${tName} pour obtenir la même épargne mensuelle qu'avec ${fGross} à ${fName}.`
      },
      {
        q: `Quelle est la différence de fiscalité entre ${fName} et ${tName} ?`,
        a: `Dans la simulation actuelle, le taux global de prélèvements (impôts + cotisations) atteint ${fTax}% à ${fName} contre ${tTax}% à ${tName} (${from.tax.sourceName} ; ${to.tax.sourceName}).`
      },
      {
        q: `Quel est l'écart de loyer entre ${fName} et ${tName} ?`,
        a: `Le loyer mensuel de référence est estimé à ${fRent} à ${fName} contre ${tRent} à ${tName}. Ajustez les curseurs ci-dessus selon votre quartier réel.`
      },
      {
        q: `D'où viennent les données fiscales et de coût de la vie ?`,
        a: `Nos barèmes proviennent directement des administrations fiscales officielles 2025/2026 et les indices de coût de la vie reposent sur la Banque mondiale (ICP), l'OCDE, Eurostat et l'US BEA.`
      }
    ],
    es: [
      {
        q: `¿Qué salario en ${tName} equivale a ${fGross} en ${fName}?`,
        a: `Tras descontar impuestos, seguridad social, alquiler y gastos diarios, necesitas aproximadamente ${eqGross} brutos al año en ${tName} para igualar el ahorro mensual de ${fGross} en ${fName}.`
      },
      {
        q: `¿Cómo se comparan los impuestos entre ${fName} y ${tName}?`,
        a: `Con los valores actuales, la carga fiscal y social efectiva es del ${fTax}% en ${fName} frente al ${tTax}% en ${tName} (${from.tax.sourceName}; ${to.tax.sourceName}).`
      },
      {
        q: `¿Cuánto varía el alquiler mensual entre ${fName} y ${tName}?`,
        a: `El alquiler de referencia es de ${fRent}/mes en ${fName} frente a ${tRent}/mes en ${tName}. Puedes mover los deslizadores superiores para introducir tu presupuesto real.`
      },
      {
        q: `¿De dónde proceden los datos de CityNetPay?`,
        a: `Usamos tablas fiscales oficiales 2025/2026 publicadas por cada agencia tributaria junto con estadísticas oficiales de World Bank ICP, OCDE, Eurostat y US BEA.`
      }
    ],
    ko: [
      {
        q: `${fName} 연봉 ${fGross}은 ${tName}에서 얼마와 비슷한 수준인가요?`,
        a: `소득세, 의무 사회보험료, 주거비 및 생활비를 모두 반영한 실질 저축 기준으로 ${tName}에서 연 약 ${eqGross}(세전)을 받아야 ${fName} ${fGross}과 동일한 월간 순저축이 가능합니다.`
      },
      {
        q: `${fName}와 ${tName}의 세금 및 사회보험 부담 차이는 어느 정도인가요?`,
        a: `현재 입력 기준으로 세금과 사회보험을 합친 실효세율은 ${fName} ${fTax}%, ${tName} ${tTax}%입니다 (${from.tax.sourceName} / ${to.tax.sourceName}).`
      },
      {
        q: `${fName}와 ${tName}의 월세 차이는 얼마나 되나요?`,
        a: `선택한 주거 유형 기준 월세는 ${fName} ${fRent}, ${tName} ${tRent} 수준이며 상단 슬라이더로 실제 예상 월세를 바로 조정할 수 있습니다.`
      },
      {
        q: `CityNetPay의 세율과 물가 데이터 출처는 무엇인가요?`,
        a: `각국 국세청의 2025/2026 공식 세율표와 세계은행 ICP, OECD, Eurostat, 미국 BEA 등 공신력 있는 공공 통계를 기반으로 계산합니다.`
      }
    ],
    zh: [
      {
        q: `在${tName}拿多少年薪，才相当于${fName}的 ${fGross}？`,
        a: `综合扣除两地真实个税、强制社保以及房租和日常开支后，在${tName}需要税前约 ${eqGross}/年，才能获得与${fName} ${fGross} 相同的每月净储蓄能力。`
      },
      {
        q: `${fName}和${tName}的综合税负差距有多大？`,
        a: `按当前年薪测算，${fName}综合有效税率（含社保）为 ${fTax}%，${tName}为 ${tTax}%（依据 ${from.tax.sourceName} 与 ${to.tax.sourceName}）。`
      },
      {
        q: `${fName}与${tName}的房租开销差多少？`,
        a: `按当前居住规格，${fName}基准月租约 ${fRent}，${tName}约 ${tRent}。如果你已有目标小区租金报价，可直接拖动上方房租滑块即时重算。`
      },
      {
        q: `CityNetPay 的税率与生活成本数据来源可靠吗？`,
        a: `全部税档基于各国税务局 2025/2026 官方公开税表编写并通过单元测试校验，生活成本基准来源于世界银行 ICP、OECD、Eurostat 与美国 BEA 官方统计。`
      }
    ]
  }

  return map[l]
}

export function buildCompareSeo(
  fromCity: CityProfile,
  toCity: CityProfile,
  result: ComparisonResult,
  locale?: string
): { title: string; description: string; h1: string; subtitle: string } {
  const l = normalizeLocale(locale)
  const f = getCityName(fromCity, l)
  const t = getCityName(toCity, l)
  const verdict = buildLocalizedVerdict(result, l)

  const titles: Record<SupportedLocale, { title: string; h1: string; subtitle: string }> = {
    en: {
      title: `${f} vs ${t}: After-Tax Salary & Cost of Living (2026)`,
      h1: `${f} vs ${t}: After-Tax Salary & Purchasing Power`,
      subtitle: `Compare 2026 net take-home pay, mandatory social security, rent, and break-even equivalent salary between ${f} (${fromCity.currency}) and ${t} (${toCity.currency}).`
    },
    ja: {
      title: `${f} vs ${t} 年収・手取り・生活費比較シミュレーター (2026)`,
      h1: `${f} vs ${t}：税引後手取りと実質購買力の徹底比較`,
      subtitle: `2026年公式税率に基づき、${f}（${fromCity.currency}）と${t}（${toCity.currency}）の手取り給与・社会保険・家賃・損益分岐年収を即時計算します。`
    },
    de: {
      title: `${f} vs ${t}: Nettogehalt & Lebenshaltungskosten Vergleich (2026)`,
      h1: `${f} vs ${t}: Echtes Nettogehalt & Kaufkraft im Vergleich`,
      subtitle: `Vergleichen Sie 2026 Nettoeinkommen, Sozialabgaben, Mieten und das äquivalente Bruttogehalt zwischen ${f} (${fromCity.currency}) und ${t} (${toCity.currency}).`
    },
    fr: {
      title: `${f} vs ${t} : Salaire Net & Coût de la Vie Comparatif (2026)`,
      h1: `${f} vs ${t} : Salaire Net et Pouvoir d'Achat Réel`,
      subtitle: `Comparez le salaire net 2026, les cotisations sociales, les loyers et le salaire brut équivalent entre ${f} (${fromCity.currency}) et ${t} (${toCity.currency}).`
    },
    es: {
      title: `${f} vs ${t}: Salario Neto y Costo de Vida Comparativa (2026)`,
      h1: `${f} vs ${t}: Salario Neto y Poder Adquisitivo Real`,
      subtitle: `Compara el sueldo neto 2026, impuestos, seguridad social, alquiler y salario equivalente entre ${f} (${fromCity.currency}) y ${t} (${toCity.currency}).`
    },
    ko: {
      title: `${f} vs ${t} 연봉 실수령액·물가 비교 계산기 (2026)`,
      h1: `${f} vs ${t}: 세후 실수령액 및 실질 구매력 비교`,
      subtitle: `2026년 공식 세율표를 기반으로 ${f}(${fromCity.currency})와 ${t}(${toCity.currency})의 세후 월급, 주거비, 월 저축액 및 동일 기준 연봉을 계산합니다.`
    },
    zh: {
      title: `${f} vs ${t} 税后薪资与生活成本对比计算器 (2026)`,
      h1: `${f} vs ${t}：真实税后薪资与搬迁购买力对比`,
      subtitle: `基于 2026 官方税档与公开生活成本基准，实时测算${f}（${fromCity.currency}）与${t}（${toCity.currency}）的税后到手、房租开销、每月净结余与等效年薪。`
    }
  }

  return { ...titles[l], description: verdict }
}

export function buildCitySeo(city: CityProfile, locale?: string): { title: string; description: string } {
  const l = normalizeLocale(locale)
  const name = getCityName(city, l)
  const cur = city.currency

  const map: Record<SupportedLocale, { title: string; description: string }> = {
    en: {
      title: `${name} After-Tax Salary Calculator & Cost of Living (2026)`,
      description: `Calculate exact 2026 net take-home pay, income tax, social security caps, and monthly living expenses in ${name} (${cur}).`
    },
    ja: {
      title: `${name} 年収手取り計算機・税金・生活費相場 (2026)`,
      description: `2026年最新税率に基づく${name}（${cur}）の所得税・社会保険料・月間手取り額と家賃・生活費基準をシミュレーション。`
    },
    de: {
      title: `${name} Brutto-Netto-Rechner & Lebenshaltungskosten (2026)`,
      description: `Berechnen Sie das exakte Nettogehalt 2026, Steuern, Sozialabgaben und Lebenshaltungskosten in ${name} (${cur}).`
    },
    fr: {
      title: `Calculateur Salaire Brut Net ${name} & Coût de la Vie (2026)`,
      description: `Estimez votre salaire net 2026, vos impôts, cotisations sociales et dépenses mensuelles à ${name} (${cur}).`
    },
    es: {
      title: `Calculadora de Salario Neto en ${name} y Costo de Vida (2026)`,
      description: `Calcula tu sueldo neto exacto 2026, impuestos, seguridad social y alquiler mensual en ${name} (${cur}).`
    },
    ko: {
      title: `${name} 연봉 실수령액 계산기 및 생활비 기준 (2026)`,
      description: `2026년 공식 세율표 기준 ${name}(${cur})의 세후 월급, 세금·보험료 및 월 생활비를 정확히 계산하세요.`
    },
    zh: {
      title: `${name}税后工资计算器与月度生活成本 (2026)`,
      description: `2026 年${name}（${cur}）精确税后实得工资计算器，包含完整税档、社保封顶与月度房租生活成本基准。`
    }
  }
  return map[l]
}

/**
 * Generates 5 clean, human-friendly salary tiers around a city's reference salary
 * for static quick-reference SEO tables (boosts AdSense approval & long-tail rankings).
 */
export function getSalaryTierAmounts(referenceSalary: number): number[] {
  const step = referenceSalary >= 50_000_000
    ? 5_000_000
    : referenceSalary >= 5_000_000
      ? 1_000_000
      : referenceSalary >= 300_000
        ? 50_000
        : 10_000

  const multipliers = [0.6, 0.8, 1.0, 1.4, 2.0]
  const raw = multipliers.map(m => Math.max(step, Math.round((referenceSalary * m) / step) * step))
  return Array.from(new Set(raw))
}
