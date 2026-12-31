<script setup lang="ts">
import {
  CITIES,
  compareCities,
  formatMoney,
  getCityBySlug
} from '#shared/engine/compare'
import { EXPAT_REGIME_SUPPORTED } from '#shared/tax/registry'
import { getFxVolatilityMetric } from '#shared/engine/roles'
import { buildLocalizedVerdict, getCityName, getCountryName, normalizeLocale } from '#shared/i18n/catalog'
import type { HouseholdType, HousingType } from '#shared/types/compare'

const props = withDefaults(defineProps<{
  initialFromSlug?: string
  initialToSlug?: string
  navigateOnCityChange?: boolean
}>(), {
  initialFromSlug: 'san-francisco',
  initialToSlug: 'tokyo',
  navigateOnCityChange: false
})

const route = useRoute()
const router = useRouter()
const localePath = useLocalePath()
const { locale } = useI18n()
const { downloadVerdictCard } = useShareCard()

const currentLocale = computed(() => normalizeLocale(locale.value))

// Core reactive state
const fromSlug = ref(props.initialFromSlug)
const toSlug = ref(props.initialToSlug)

const fromCity = computed(() => getCityBySlug(fromSlug.value) || CITIES[0])
const toCity = computed(() => getCityBySlug(toSlug.value) || CITIES[16])

const parseNumQuery = (key: string, fallback: number): number => {
  const raw = route.query[key]
  const num = Number(Array.isArray(raw) ? raw[0] : raw)
  return Number.isFinite(num) && num >= 0 ? num : fallback
}

const fromSalary = ref<number>(parseNumQuery('fromSalary', fromCity.value.defaultReferenceSalaryLocal))
const toSalary = ref<number>(parseNumQuery('toSalary', toCity.value.defaultReferenceSalaryLocal))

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
const includeChildcare = ref(household.value === 'family')

const fromExpatRegime = ref(fromCity.value.jurisdictionId === 'sg')
const toExpatRegime = ref(toCity.value.jurisdictionId === 'sg')

const customRentFrom = ref<number | null>(null)
const customRentTo = ref<number | null>(null)

// Sync when route props change
watch(() => [props.initialFromSlug, props.initialToSlug], ([nf, nt]) => {
  if (nf && nf !== fromSlug.value) {
    fromSlug.value = nf
    const c = getCityBySlug(nf)
    if (c) {
      fromSalary.value = parseNumQuery('fromSalary', c.defaultReferenceSalaryLocal)
      customRentFrom.value = null
      fromExpatRegime.value = c.jurisdictionId === 'sg'
    }
  }
  if (nt && nt !== toSlug.value) {
    toSlug.value = nt
    const c = getCityBySlug(nt)
    if (c) {
      toSalary.value = parseNumQuery('toSalary', c.defaultReferenceSalaryLocal)
      customRentTo.value = null
      toExpatRegime.value = c.jurisdictionId === 'sg'
    }
  }
})

const DOSSIER_CTA: Record<string, string> = {
  en: 'PDF Dossier ($9.90)',
  ja: '交渉用PDFレポート ($9.90)',
  de: 'PDF-Gehaltsbericht ($9.90)',
  fr: 'Rapport PDF ($9.90)',
  es: 'Informe PDF ($9.90)',
  ko: '협상용 PDF 리포트 ($9.90)',
  zh: 'PDF 谈薪报告 ($9.90)'
}
const dossierCtaLabel = computed(() => DOSSIER_CTA[currentLocale.value] || DOSSIER_CTA.en)

const toFxVol = computed(() => {
  if (fromCity.value.currency === toCity.value.currency) return null
  const m = getFxVolatilityMetric(toCity.value.currency)
  return m && m.range52wPct >= 0.5 ? m : null
})

const embedCopied = ref(false)
const copyEmbedCode = async () => {
  if (typeof navigator === 'undefined') return
  const iframeCode = `<iframe src="https://citynetpay.com/embed/compare?from=${fromCity.value.slug}&to=${toCity.value.slug}" width="100%" height="340" style="border:0;border-radius:16px;" loading="lazy" title="${fromCity.value.nameEn} vs ${toCity.value.nameEn} Salary Calculator"></iframe><p style="font-size:12px;">Powered by <a href="https://citynetpay.com/compare/${fromCity.value.slug}-vs-${toCity.value.slug}/" target="_blank" rel="noopener">CityNetPay</a></p>`
  try {
    await navigator.clipboard.writeText(iframeCode)
    embedCopied.value = true
    setTimeout(() => { embedCopied.value = false }, 2200)
  } catch {}
}

const dossierUrl = computed(() => {
  const qs = new URLSearchParams({
    from: fromCity.value.slug,
    to: toCity.value.slug,
    fromSalary: String(Math.round(Number(fromSalary.value) || 0)),
    toSalary: String(Math.round(Number(toSalary.value) || 0)),
    household: household.value,
    housing: housing.value,
    fromExpat: fromExpatRegime.value ? '1' : '0',
    toExpat: toExpatRegime.value ? '1' : '0'
  })
  return `${localePath('/dossier')}?${qs.toString()}`
})

// Reset defaults when user selects a different city in dropdown
const onSelectFromCity = (newSlug: string) => {
  if (newSlug === toSlug.value) {
    swapCities()
    return
  }
  fromSlug.value = newSlug
  const c = getCityBySlug(newSlug)
  if (c) {
    fromSalary.value = c.defaultReferenceSalaryLocal
    customRentFrom.value = null
    fromExpatRegime.value = c.jurisdictionId === 'sg'
  }
  if (props.navigateOnCityChange) {
    router.push(localePath(`/compare/${fromSlug.value}-vs-${toSlug.value}`))
  }
}

const onSelectToCity = (newSlug: string) => {
  if (newSlug === fromSlug.value) {
    swapCities()
    return
  }
  toSlug.value = newSlug
  const c = getCityBySlug(newSlug)
  if (c) {
    toSalary.value = c.defaultReferenceSalaryLocal
    customRentTo.value = null
    toExpatRegime.value = c.jurisdictionId === 'sg'
  }
  if (props.navigateOnCityChange) {
    router.push(localePath(`/compare/${fromSlug.value}-vs-${toSlug.value}`))
  }
}

const swapCities = () => {
  const prevFrom = fromSlug.value
  const prevFromSal = fromSalary.value
  const prevFromExpat = fromExpatRegime.value
  const prevFromRent = customRentFrom.value

  fromSlug.value = toSlug.value
  fromSalary.value = toSalary.value
  fromExpatRegime.value = toExpatRegime.value
  customRentFrom.value = customRentTo.value

  toSlug.value = prevFrom
  toSalary.value = prevFromSal
  toExpatRegime.value = prevFromExpat
  customRentTo.value = prevFromRent

  if (props.navigateOnCityChange) {
    router.push(localePath(`/compare/${fromSlug.value}-vs-${toSlug.value}`))
  }
}

watch(household, (h) => {
  if (h === 'family') {
    housing.value = '3br-family'
    includeChildcare.value = true
  } else if (housing.value === '3br-family') {
    housing.value = '1br-center'
    includeChildcare.value = false
  }
  customRentFrom.value = null
  customRentTo.value = null
})

watch(housing, () => {
  customRentFrom.value = null
  customRentTo.value = null
})

const result = computed(() =>
  compareCities({
    fromCitySlug: fromSlug.value,
    toCitySlug: toSlug.value,
    fromGrossAnnualLocal: Number(fromSalary.value) || 0,
    toGrossAnnualLocal: Number(toSalary.value) || 0,
    fromExpatRegime: fromExpatRegime.value,
    toExpatRegime: toExpatRegime.value,
    lifestyle: {
      household: household.value,
      housing: housing.value,
      customRentFromLocal: customRentFrom.value,
      customRentToLocal: customRentTo.value,
      includeChildcare: includeChildcare.value
    }
  })
)

const fromExpatConfig = computed(() => EXPAT_REGIME_SUPPORTED[fromCity.value.jurisdictionId])
const toExpatConfig = computed(() => EXPAT_REGIME_SUPPORTED[toCity.value.jurisdictionId])

const activeRentFrom = computed({
  get: () => customRentFrom.value ?? result.value.from.expenses.rent,
  set: (v: number) => { customRentFrom.value = Number(v) }
})
const activeRentTo = computed({
  get: () => customRentTo.value ?? result.value.to.expenses.rent,
  set: (v: number) => { customRentTo.value = Number(v) }
})

const applyEquivalentSalary = () => {
  toSalary.value = result.value.equivalent.requiredGrossLocal
}

const copied = ref(false)
const copyShareLink = async () => {
  if (!import.meta.client) return
  const params = new URLSearchParams({
    fromSalary: String(Math.round(fromSalary.value)),
    toSalary: String(Math.round(toSalary.value)),
    household: household.value,
    housing: housing.value
  })
  const url = `${window.location.origin}${localePath(`/compare/${fromSlug.value}-vs-${toSlug.value}`)}?${params.toString()}`
  try {
    await navigator.clipboard.writeText(url)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    // ignore clipboard failures
  }
}

const handleDownloadCard = () => {
  downloadVerdictCard(result.value, currentLocale.value)
}

const localizedVerdict = computed(() => buildLocalizedVerdict(result.value, currentLocale.value))

const cityOptions = computed(() =>
  CITIES.map(c => ({
    value: c.slug,
    label: `${getCityName(c, currentLocale.value)} (${getCountryName(c, currentLocale.value)} · ${c.currency})`
  }))
)

defineExpose({ result })
</script>

<template>
  <div class="space-y-6">
    <!-- Input Panel -->
    <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-sm">
      <div class="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-5 items-start">
        <!-- Source City Card -->
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <label class="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {{ $t('compare.fromCity') }}
            </label>
            <span class="text-xs font-mono text-zinc-500">{{ fromCity.currency }}</span>
          </div>

          <select
            :value="fromSlug"
            class="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm font-medium text-zinc-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            @change="onSelectFromCity(($event.target as HTMLSelectElement).value)"
          >
            <option v-for="opt in cityOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
          </select>

          <div>
            <label class="block text-xs text-zinc-500 mb-1.5">{{ $t('compare.grossAnnual') }}</label>
            <div class="relative">
              <span class="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-zinc-500">
                {{ fromCity.currencySymbol }}
              </span>
              <input
                v-model.number="fromSalary"
                type="number"
                min="0"
                step="1000"
                class="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-12 pr-4 py-2.5 font-mono text-base font-semibold text-zinc-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              >
            </div>
          </div>

          <!-- Optional Expat Tax Regime Toggle -->
          <label v-if="fromExpatConfig" class="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
            <input v-model="fromExpatRegime" type="checkbox" class="rounded border-zinc-400 text-emerald-600 focus:ring-emerald-500">
            <span>{{ fromExpatConfig[currentLocale] || fromExpatConfig.en }}</span>
          </label>

          <!-- Custom Rent Slider -->
          <div class="pt-1">
            <div class="flex items-center justify-between text-xs mb-1">
              <span class="text-zinc-500">{{ $t('compare.customRent') }}</span>
              <div class="flex items-center gap-2">
                <span class="font-mono font-semibold text-zinc-900 dark:text-white">
                  {{ formatMoney(activeRentFrom, fromCity.currency) }}/mo
                </span>
                <button
                  v-if="customRentFrom !== null"
                  type="button"
                  class="text-emerald-600 hover:underline"
                  @click="customRentFrom = null"
                >
                  {{ $t('compare.resetRent') }}
                </button>
              </div>
            </div>
            <input
              v-model.number="activeRentFrom"
              type="range"
              :min="Math.round(fromCity.monthlyCostsLocal.rent1brSuburb * 0.4)"
              :max="Math.round(fromCity.monthlyCostsLocal.rent3brFamily * 1.6)"
              :step="fromCity.currency === 'JPY' || fromCity.currency === 'KRW' ? 5000 : 50"
              class="w-full accent-indigo-600"
            >
          </div>
        </div>

        <!-- Swap Button -->
        <div class="flex lg:flex-col items-center justify-center lg:pt-12">
          <UButton
            icon="i-heroicons-arrows-right-left"
            color="gray"
            variant="soft"
            size="md"
            :title="$t('compare.swap')"
            @click="swapCities"
          />
        </div>

        <!-- Target City Card -->
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <label class="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              {{ $t('compare.toCity') }}
            </label>
            <span class="text-xs font-mono text-zinc-500">{{ toCity.currency }}</span>
          </div>

          <select
            :value="toSlug"
            class="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm font-medium text-zinc-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            @change="onSelectToCity(($event.target as HTMLSelectElement).value)"
          >
            <option v-for="opt in cityOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
          </select>

          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="text-xs text-zinc-500">{{ $t('compare.grossAnnual') }}</label>
              <button
                type="button"
                class="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                @click="applyEquivalentSalary"
              >
                {{ $t('compare.useEquivalent') }} ({{ formatMoney(result.equivalent.requiredGrossLocal, toCity.currency, true) }})
              </button>
            </div>
            <div class="relative">
              <span class="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-zinc-500">
                {{ toCity.currencySymbol }}
              </span>
              <input
                v-model.number="toSalary"
                type="number"
                min="0"
                step="1000"
                class="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-12 pr-4 py-2.5 font-mono text-base font-semibold text-zinc-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              >
            </div>
          </div>

          <label v-if="toExpatConfig" class="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
            <input v-model="toExpatRegime" type="checkbox" class="rounded border-zinc-400 text-emerald-600 focus:ring-emerald-500">
            <span>{{ toExpatConfig[currentLocale] || toExpatConfig.en }}</span>
          </label>

          <!-- Custom Rent Slider -->
          <div class="pt-1">
            <div class="flex items-center justify-between text-xs mb-1">
              <span class="text-zinc-500">{{ $t('compare.customRent') }}</span>
              <div class="flex items-center gap-2">
                <span class="font-mono font-semibold text-zinc-900 dark:text-white">
                  {{ formatMoney(activeRentTo, toCity.currency) }}/mo
                </span>
                <button
                  v-if="customRentTo !== null"
                  type="button"
                  class="text-emerald-600 hover:underline"
                  @click="customRentTo = null"
                >
                  {{ $t('compare.resetRent') }}
                </button>
              </div>
            </div>
            <input
              v-model.number="activeRentTo"
              type="range"
              :min="Math.round(toCity.monthlyCostsLocal.rent1brSuburb * 0.4)"
              :max="Math.round(toCity.monthlyCostsLocal.rent3brFamily * 1.6)"
              :step="toCity.currency === 'JPY' || toCity.currency === 'KRW' ? 5000 : 50"
              class="w-full accent-emerald-600"
            >
          </div>
        </div>
      </div>

      <!-- Lifestyle Controls Bar -->
      <div class="mt-6 pt-5 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4">
        <div class="flex flex-wrap items-center gap-3">
          <div class="flex items-center gap-1.5">
            <span class="text-xs font-medium text-zinc-500">{{ $t('compare.household') }}:</span>
            <div class="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-700 p-0.5 bg-zinc-50 dark:bg-zinc-950">
              <button
                v-for="h in (['single', 'couple', 'family'] as const)"
                :key="h"
                type="button"
                class="px-2.5 py-1 text-xs rounded-md font-medium transition-colors"
                :class="household === h ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-600 dark:text-zinc-400'"
                @click="household = h"
              >
                {{ $t(`compare.${h}`) }}
              </button>
            </div>
          </div>

          <div class="flex items-center gap-1.5">
            <span class="text-xs font-medium text-zinc-500">{{ $t('compare.housing') }}:</span>
            <div class="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-700 p-0.5 bg-zinc-50 dark:bg-zinc-950">
              <button
                type="button"
                class="px-2.5 py-1 text-xs rounded-md font-medium transition-colors"
                :class="housing === '1br-center' ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-600 dark:text-zinc-400'"
                @click="housing = '1br-center'"
              >
                {{ $t('compare.housingCenter') }}
              </button>
              <button
                type="button"
                class="px-2.5 py-1 text-xs rounded-md font-medium transition-colors"
                :class="housing === '1br-suburb' ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-600 dark:text-zinc-400'"
                @click="housing = '1br-suburb'"
              >
                {{ $t('compare.housingSuburb') }}
              </button>
              <button
                type="button"
                class="px-2.5 py-1 text-xs rounded-md font-medium transition-colors"
                :class="housing === '3br-family' ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-600 dark:text-zinc-400'"
                @click="housing = '3br-family'"
              >
                {{ $t('compare.housingFamily') }}
              </button>
            </div>
          </div>

          <label v-if="household === 'family'" class="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer">
            <input v-model="includeChildcare" type="checkbox" class="rounded border-zinc-400 text-emerald-600">
            <span>{{ $t('compare.includeChildcare') }}</span>
          </label>
        </div>

        <div class="flex flex-wrap items-center gap-3 text-xs text-zinc-500 font-mono">
          <span>{{ $t('compare.fxUpdated') }}: {{ result.fxDate }}</span>
          <span
            v-if="toFxVol"
            class="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
          >
            {{ toFxVol.currency }} 52W: {{ toFxVol.low52w }}–{{ toFxVol.high52w }} (Vol {{ toFxVol.annualizedVolPct }}%)
          </span>
        </div>
      </div>
    </div>

    <!-- Verdict Banner & Share Actions -->
    <div class="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-50 via-white to-teal-50/40 dark:from-emerald-950/30 dark:via-zinc-900 dark:to-zinc-900 p-5 sm:p-6">
      <div class="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-5">
        <div class="space-y-1.5 max-w-3xl">
          <div class="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            {{ $t('compare.verdictTitle') }}
          </div>
          <p class="text-base sm:text-lg font-semibold text-zinc-900 dark:text-white leading-snug">
            {{ localizedVerdict }}
          </p>
        </div>

        <div class="flex flex-wrap gap-2 flex-shrink-0">
          <UButton
            color="emerald"
            variant="solid"
            size="sm"
            icon="i-heroicons-arrow-down-tray"
            @click="handleDownloadCard"
          >
            {{ $t('compare.downloadCard') }}
          </UButton>
          <NuxtLink :to="dossierUrl">
            <UButton
              color="primary"
              variant="soft"
              size="sm"
              icon="i-heroicons-document-text"
            >
              {{ dossierCtaLabel }}
            </UButton>
          </NuxtLink>
          <UButton
            color="gray"
            variant="outline"
            size="sm"
            :icon="copied ? 'i-heroicons-check' : 'i-heroicons-link'"
            @click="copyShareLink"
          >
            {{ copied ? $t('compare.copied') : $t('compare.copyLink') }}
          </UButton>
          <UButton
            color="gray"
            variant="ghost"
            size="sm"
            :icon="embedCopied ? 'i-heroicons-check' : 'i-heroicons-code-bracket'"
            @click="copyEmbedCode"
          >
            {{ embedCopied ? 'Embed Copied!' : 'Embed' }}
          </UButton>
        </div>
      </div>

      <!-- 3 Headline KPI Tiles -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="rounded-xl bg-white/90 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800 p-4">
          <div class="text-xs text-zinc-500 mb-1">{{ $t('compare.monthlyDiff') }}</div>
          <div
            class="text-2xl font-mono font-bold"
            :class="result.monthlySavingsDiffUsd >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-indigo-600 dark:text-indigo-400'"
          >
            {{ result.monthlySavingsDiffUsd >= 0 ? '+' : '' }}{{ formatMoney(result.monthlySavingsDiffUsd, 'USD') }}/mo
          </div>
          <div class="text-xs text-zinc-500 mt-1">
            {{ getCityName(toCity, currentLocale) }} vs {{ getCityName(fromCity, currentLocale) }}
          </div>
        </div>

        <div class="rounded-xl bg-white/90 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800 p-4">
          <div class="text-xs text-zinc-500 mb-1">{{ $t('compare.fiveYearDiff') }}</div>
          <div
            class="text-2xl font-mono font-bold"
            :class="result.fiveYearSavingsDiffUsd >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-indigo-600 dark:text-indigo-400'"
          >
            {{ result.fiveYearSavingsDiffUsd >= 0 ? '+' : '' }}{{ formatMoney(result.fiveYearSavingsDiffUsd, 'USD') }}
          </div>
          <div class="text-xs text-zinc-500 mt-1">
            {{ formatMoney(result.to.fiveYearSavingsUsd, 'USD') }} vs {{ formatMoney(result.from.fiveYearSavingsUsd, 'USD') }}
          </div>
        </div>

        <div class="rounded-xl bg-white/90 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800 p-4">
          <div class="text-xs text-zinc-500 mb-1">{{ $t('compare.equivalentNeeded') }}</div>
          <div class="text-2xl font-mono font-bold text-zinc-900 dark:text-white">
            {{ formatMoney(result.equivalent.requiredGrossLocal, toCity.currency) }}
          </div>
          <div class="text-xs text-zinc-500 mt-1">
            ≈ {{ formatMoney(result.equivalent.requiredGrossUsd, 'USD') }}/yr ({{ getCityName(toCity, currentLocale) }})
          </div>
        </div>
      </div>
    </div>

    <!-- Charts -->
    <CompareChartsSection :result="result" />

    <!-- Tax Warnings + Detailed Breakdowns -->
    <CompareTaxBreakdownTable :result="result" />
  </div>
</template>
