<script setup lang="ts">
import {
  CITIES,
  compareCities,
  formatMoney,
  getCityBySlug
} from '#shared/engine/compare'

definePageMeta({
  layout: false
})

const route = useRoute()
const isWhiteLabel = computed(() => route.query.whitelabel === '1')
const customBrand = computed(() => String(route.query.brand || '').trim().slice(0, 40))

useSeoMeta({
  title: 'Embeddable Salary & Relocation Widget',
  robots: 'noindex, follow'
})

const fromSlug = ref(String(route.query.from || 'san-francisco'))
const toSlug = ref(String(route.query.to || 'tokyo'))

const fromCity = computed(() => getCityBySlug(fromSlug.value) || CITIES[0]!)
const toCity = computed(() => getCityBySlug(toSlug.value) || CITIES[22]!)

const fromSalary = ref(Number(route.query.fromSalary) || fromCity.value.defaultReferenceSalaryLocal)
const toSalary = ref(Number(route.query.toSalary) || toCity.value.defaultReferenceSalaryLocal)

watch(fromSlug, (slug) => {
  const c = getCityBySlug(slug)
  if (c) fromSalary.value = c.defaultReferenceSalaryLocal
})
watch(toSlug, (slug) => {
  const c = getCityBySlug(slug)
  if (c) toSalary.value = c.defaultReferenceSalaryLocal
})

const result = computed(() =>
  compareCities({
    fromCitySlug: fromCity.value.slug,
    toCitySlug: toCity.value.slug,
    fromGrossAnnualLocal: Number(fromSalary.value) || 0,
    toGrossAnnualLocal: Number(toSalary.value) || 0
  })
)

const fullCompareUrl = computed(() =>
  `https://citynetpay.com/compare/${fromCity.value.slug}-vs-${toCity.value.slug}/?fromSalary=${Math.round(Number(fromSalary.value) || 0)}&toSalary=${Math.round(Number(toSalary.value) || 0)}`
)
</script>

<template>
  <div class="min-h-screen bg-white text-zinc-900 p-4 font-sans">
    <div class="max-w-xl mx-auto rounded-2xl border border-zinc-200 bg-white shadow-sm p-4 space-y-4">
      <div class="flex items-center justify-between gap-2">
        <div class="text-xs font-mono font-bold uppercase tracking-wider text-emerald-700">
          2026 After-Tax Salary &amp; Savings Calculator
        </div>
        <a
          :href="fullCompareUrl"
          target="_blank"
          rel="noopener"
          class="text-xs font-semibold text-emerald-700 hover:underline"
        >
          Full Breakdown →
        </a>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="space-y-1.5">
          <select
            v-model="fromSlug"
            class="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium bg-white"
          >
            <option v-for="c in CITIES" :key="c.slug" :value="c.slug">
              {{ c.nameEn }} ({{ c.currency }})
            </option>
          </select>
          <input
            v-model.number="fromSalary"
            type="number"
            min="0"
            step="1000"
            class="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-sm font-semibold"
          >
          <div class="text-[11px] text-zinc-500 font-mono">
            Tax: {{ (result.from.tax.effectiveTaxRate * 100).toFixed(1) }}% · Net: {{ formatMoney(result.from.tax.netMonthly, fromCity.currency) }}/mo
          </div>
        </div>

        <div class="space-y-1.5">
          <select
            v-model="toSlug"
            class="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium bg-white"
          >
            <option v-for="c in CITIES" :key="c.slug" :value="c.slug">
              {{ c.nameEn }} ({{ c.currency }})
            </option>
          </select>
          <input
            v-model.number="toSalary"
            type="number"
            min="0"
            step="1000"
            class="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-sm font-semibold"
          >
          <div class="text-[11px] text-zinc-500 font-mono">
            Tax: {{ (result.to.tax.effectiveTaxRate * 100).toFixed(1) }}% · Net: {{ formatMoney(result.to.tax.netMonthly, toCity.currency) }}/mo
          </div>
        </div>
      </div>

      <div class="rounded-xl bg-emerald-50 border border-emerald-200 p-3 grid grid-cols-2 gap-3 text-center">
        <div>
          <div class="text-[11px] text-zinc-600">5-Year Net Savings Diff</div>
          <div class="text-base font-mono font-bold text-emerald-700">
            {{ result.fiveYearSavingsDiffUsd >= 0 ? '+' : '' }}{{ formatMoney(result.fiveYearSavingsDiffUsd, 'USD') }}
          </div>
        </div>
        <div>
          <div class="text-[11px] text-zinc-600">Break-Even in {{ toCity.nameEn }}</div>
          <div class="text-base font-mono font-bold text-zinc-900">
            {{ formatMoney(result.equivalent.requiredGrossLocal, toCity.currency) }}
          </div>
        </div>
      </div>

      <div class="flex items-center justify-between text-[11px] text-zinc-500 pt-1 border-t border-zinc-100">
        <span>30 Global Cities · 25 Tax Jurisdictions</span>
        <span v-if="isWhiteLabel" class="font-mono font-semibold text-zinc-700">
          {{ customBrand || '2026 Compensation Calculator' }}
        </span>
        <a
          v-else
          href="https://citynetpay.com/"
          target="_blank"
          rel="noopener"
          class="font-mono font-semibold text-zinc-700 hover:text-emerald-700"
        >
          Powered by CityNetPay
        </a>
      </div>
    </div>
  </div>
</template>
