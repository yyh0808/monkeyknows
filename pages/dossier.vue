<script setup lang="ts">
import {
  CITIES,
  compareCities,
  formatMoney,
  getCityBySlug
} from '#shared/engine/compare'
import { buildLocalizedVerdict, getCityName, normalizeLocale } from '#shared/i18n/catalog'
import type { HouseholdType, HousingType } from '#shared/types/compare'

const route = useRoute()
const localePath = useLocalePath()
const { locale } = useI18n()
const config = useRuntimeConfig()
const currentLocale = computed(() => normalizeLocale(locale.value))

useSeoMeta({
  title: 'Executive Relocation & Offer Negotiation PDF Dossier',
  description: '4-section printable PDF report: 3-tier counter-offer matrix, ±10% FX stress test, 5-year net wealth compounding, and first-90-days relocation tax checklist.',
  robots: 'noindex, nofollow'
})

// Reactive dossier inputs (populated from query string OR verified Stripe session metadata)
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

// Payment verification state
const isPaid = ref(false)
const verifying = ref(false)
const checkoutLoading = ref(false)
const checkoutError = ref('')
const customerEmail = ref<string | null>(null)
const stripeNotReadyNotice = ref(false)

onMounted(async () => {
  const sessionId = typeof route.query.session_id === 'string' ? route.query.session_id : ''
  if (!sessionId) return
  verifying.value = true
  try {
    const res = await $fetch<{
      paid: boolean
      customerEmail?: string | null
      params?: Record<string, string>
    }>(`${config.public.workerApiUrl}/api/v1/checkout/verify`, {
      query: { session_id: sessionId }
    })
    if (res.paid) {
      isPaid.value = true
      customerEmail.value = res.customerEmail || null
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
    }
  } catch {
    checkoutError.value = 'Could not verify payment session. Please refresh or contact contact@citynetpay.com.'
  } finally {
    verifying.value = false
  }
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

// 3-Tier Counter-Offer Matrix: Current Offer, Break-Even Match, +15% Target Negotiation Anchor
const negotiationTiers = computed(() => {
  const eq = result.value.equivalent.requiredGrossLocal
  const tiers = [
    { label: 'Current Target Offer', gross: toSalary.value, badge: 'Baseline' },
    { label: 'Break-Even Savings Match', gross: eq, badge: 'Floor Anchor' },
    { label: 'Recommended Counter-Offer (+15%)', gross: Math.round((eq * 1.15) / 1000) * 1000, badge: 'Target Ask' }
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

// FX Stress Test (-10% / Base / +10% target currency movement against USD)
const fxStressRows = computed(() => {
  const baseSavings = result.value.to.monthlySavingsUsd
  const fromSavings = result.value.from.monthlySavingsUsd
  return [
    { label: `${toCity.value.currency} weakens -10% vs USD`, mult: 0.9 },
    { label: `Current ECB FX Snapshot (${result.value.fxDate})`, mult: 1.0 },
    { label: `${toCity.value.currency} strengthens +10% vs USD`, mult: 1.1 }
  ].map(s => {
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

// 1 / 3 / 5-Year Wealth Projection (assuming 5% conservative annual investment return on surplus savings)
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

async function startStripeCheckout() {
  checkoutLoading.value = true
  checkoutError.value = ''
  stripeNotReadyNotice.value = false
  try {
    const res = await $fetch<{ configured?: boolean; url?: string; message?: string }>(
      `${config.public.workerApiUrl}/api/v1/checkout/dossier`,
      {
        method: 'POST',
        body: {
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
        ← Back to {{ getCityName(fromCity, currentLocale) }} vs {{ getCityName(toCity, currentLocale) }} Comparator
      </NuxtLink>

      <div class="flex items-center gap-3">
        <UButton
          v-if="isPaid"
          color="emerald"
          icon="i-heroicons-printer"
          @click="printPdf"
        >
          Save / Print Full PDF
        </UButton>
        <UButton
          v-else
          color="emerald"
          :loading="checkoutLoading"
          icon="i-heroicons-lock-open"
          @click="startStripeCheckout"
        >
          Unlock Full PDF Dossier · $9.90
        </UButton>
      </div>
    </div>

    <div v-if="verifying" class="rounded-2xl border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 p-5 text-sm text-emerald-800 dark:text-emerald-300">
      Verifying your Stripe payment session...
    </div>

    <div v-if="isPaid" class="rounded-2xl border border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
      <div class="text-sm text-emerald-900 dark:text-emerald-200">
        <strong>Unlocked!</strong> Full Executive Dossier ready{{ customerEmail ? ` for ${customerEmail}` : '' }}. Click <strong>Save / Print Full PDF</strong> to export clean A4/Letter PDF.
      </div>
      <UButton color="emerald" size="xs" icon="i-heroicons-printer" @click="printPdf">Download PDF</UButton>
    </div>

    <div v-if="checkoutError" class="rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 p-4 text-sm text-rose-700 dark:text-rose-300 print:hidden">
      {{ checkoutError }}
    </div>

    <div v-if="stripeNotReadyNotice" class="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200 print:hidden">
      <strong>Stripe Checkout activation pending:</strong> Live $9.90 PDF billing activates automatically once Stripe payment keys are connected on this environment. Contact <a href="mailto:contact@citynetpay.com" class="underline">contact@citynetpay.com</a> for early access.
    </div>

    <!-- Dossier Cover & Section 1 (Always Visible as Free Executive Preview) -->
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
        <h2 class="text-base font-bold text-zinc-900 dark:text-white">1. Executive Verdict &amp; Break-Even Anchor</h2>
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
          <div class="text-xs text-zinc-500">Break-Even Offer in {{ toCity.nameEn }}</div>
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

    <!-- Paywall Gate (Shown Only When Not Yet Paid) -->
    <section
      v-if="!isPaid"
      class="rounded-2xl border-2 border-emerald-500/50 bg-gradient-to-br from-emerald-50/60 via-white to-teal-50/40 dark:from-emerald-950/30 dark:via-zinc-900 dark:to-zinc-950 p-6 sm:p-8 space-y-5 print:hidden"
    >
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1">
          <span class="inline-block text-[11px] font-mono font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">
            One-Time Payment · $9.90 USD
          </span>
          <h2 class="text-xl font-bold text-zinc-900 dark:text-white">
            Unlock Sections 2–4 &amp; Boardroom-Ready PDF Export
          </h2>
          <p class="text-sm text-zinc-600 dark:text-zinc-400">
            Negotiate a higher relocation package with verifiable 2026 tax schedules and FX stress math.
          </p>
        </div>

        <UButton
          color="emerald"
          size="lg"
          :loading="checkoutLoading"
          icon="i-heroicons-credit-card"
          class="flex-shrink-0"
          @click="startStripeCheckout"
        >
          Pay $9.90 via Stripe
        </UButton>
      </div>

      <ul class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-zinc-700 dark:text-zinc-300">
        <li class="flex items-start gap-2">
          <UIcon name="i-heroicons-check-circle" class="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
          <span><strong>Section 2:</strong> 3-Tier Counter-Offer Negotiation Matrix (Floor vs +15% Target Ask)</span>
        </li>
        <li class="flex items-start gap-2">
          <UIcon name="i-heroicons-check-circle" class="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
          <span><strong>Section 3:</strong> ±10% FX Volatility Stress Test &amp; 1/3/5-Year Compounded Wealth Model</span>
        </li>
        <li class="flex items-start gap-2">
          <UIcon name="i-heroicons-check-circle" class="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
          <span><strong>Section 4:</strong> Statutory Tax-Trap Audit &amp; First-90-Days Relocation Checklist</span>
        </li>
        <li class="flex items-start gap-2">
          <UIcon name="i-heroicons-check-circle" class="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
          <span><strong>Instant Print-to-PDF:</strong> Clean A4/Letter formatting ready to share with your partner or HR</span>
        </li>
      </ul>
    </section>

    <!-- Paid Sections 2, 3 & 4 -->
    <template v-if="isPaid">
      <!-- Section 2: 3-Tier Counter-Offer Negotiation Matrix -->
      <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-4">
        <h2 class="text-base font-bold text-zinc-900 dark:text-white">2. Offer Negotiation &amp; Counter-Proposal Matrix</h2>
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

      <!-- Section 3: FX Stress Test & Compounded Wealth Projection -->
      <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-6">
        <div class="space-y-3">
          <h2 class="text-base font-bold text-zinc-900 dark:text-white">3A. ±10% Exchange Rate Volatility Stress Test</h2>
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
          <h2 class="text-base font-bold text-zinc-900 dark:text-white">3B. 1 / 3 / 5-Year Compounded Net Wealth Projection (5% Annual Return)</h2>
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

      <!-- Section 4: Tax Audit & First-90-Days Relocation Checklist -->
      <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-4">
        <h2 class="text-base font-bold text-zinc-900 dark:text-white">4. Statutory Tax-Trap Audit &amp; First-90-Days Action Plan</h2>
        <div v-if="result.from.tax.warnings.length || result.to.tax.warnings.length" class="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-800 p-4 space-y-1.5 text-xs text-amber-900 dark:text-amber-200">
          <div class="font-semibold uppercase tracking-wider">Jurisdiction Tax Warnings</div>
          <ul class="list-disc pl-4 space-y-1">
            <li v-for="(w, i) in [...result.from.tax.warnings, ...result.to.tax.warnings]" :key="i">{{ w }}</li>
          </ul>
        </div>
        <ol class="list-decimal pl-5 space-y-2 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <li><strong>Negotiation Anchor:</strong> Request at least <strong>{{ formatMoney(result.equivalent.requiredGrossLocal, toCity.currency) }}</strong> gross in {{ toCity.nameEn }} (or ask for a relocation sign-on bonus covering 2–3 months of apartment deposit + flight costs).</li>
          <li><strong>Tax Residency Split-Year Timing:</strong> Confirm statutory residency cutoff dates (e.g. 183-day rule, UK SRT, Japan Jan 1 Resident Tax cutoff, or US state domicile severance) before setting your official start date.</li>
          <li><strong>Equity / RSU Sourcing:</strong> Verify with HR payroll how unvested RSUs or options are taxed across {{ fromCity.countryNameEn }} and {{ toCity.countryNameEn }} double-taxation treaties.</li>
          <li><strong>Day-1 Banking &amp; FX:</strong> Open a multi-currency transfer account before transferring rent deposits from {{ fromCity.currency }} to {{ toCity.currency }} to avoid 3%–5% retail bank FX spreads.</li>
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
