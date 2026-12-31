<script setup lang="ts">
import type { CityProfile } from '#shared/types/city'
import { buildCitySnapshot, compareCities, DEFAULT_LIFESTYLE, formatMoney } from '#shared/engine/compare'
import { getCityName, getSalaryTierAmounts } from '#shared/i18n/catalog'

const props = defineProps<{
  fromCity: CityProfile
  toCity?: CityProfile | null
}>()

const { locale } = useI18n()
const fromName = computed(() => getCityName(props.fromCity, locale.value))
const toName = computed(() => props.toCity ? getCityName(props.toCity, locale.value) : '')

const pairRows = computed(() => {
  if (!props.toCity) return []
  const tiers = getSalaryTierAmounts(props.fromCity.defaultReferenceSalaryLocal)
  return tiers.map((gross) => {
    const res = compareCities({
      fromCitySlug: props.fromCity.slug,
      toCitySlug: props.toCity!.slug,
      fromGrossAnnualLocal: gross,
      toGrossAnnualLocal: null
    })
    return {
      gross,
      fromNetMo: res.from.tax.netMonthly,
      fromTaxPct: (res.from.tax.effectiveTaxRate * 100).toFixed(1),
      eqGross: res.equivalent.requiredGrossLocal,
      eqGrossUsd: res.equivalent.requiredGrossUsd,
      fromSavingsUsd: res.from.monthlySavingsUsd
    }
  })
})

const singleRows = computed(() => {
  if (props.toCity) return []
  const tiers = getSalaryTierAmounts(props.fromCity.defaultReferenceSalaryLocal)
  return tiers.map((gross) => {
    const snap = buildCitySnapshot(props.fromCity, gross, DEFAULT_LIFESTYLE, {
      expatTaxRegime: props.fromCity.jurisdictionId === 'sg'
    })
    return {
      gross,
      netAnnual: snap.tax.netAnnual,
      netMonthly: snap.tax.netMonthly,
      netMonthlyUsd: snap.netMonthlyUsd,
      effTaxPct: (snap.tax.effectiveTaxRate * 100).toFixed(1),
      savingsUsd: snap.monthlySavingsUsd
    }
  })
})
</script>

<template>
  <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 space-y-4">
    <div>
      <h2 class="text-lg sm:text-xl font-bold text-zinc-900 dark:text-white">
        {{ toCity ? $t('compare.tiersTitle') : $t('city.tiersTitle', { city: fromName }) }}
      </h2>
      <p v-if="toCity" class="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
        {{ $t('compare.tiersDesc') }}
      </p>
    </div>

    <!-- Dual-City 5-Tier Comparison Table -->
    <div v-if="toCity" class="overflow-x-auto">
      <table class="w-full text-sm text-left border-collapse">
        <thead>
          <tr class="border-b border-zinc-200 dark:border-zinc-800 text-xs uppercase tracking-wider text-zinc-500">
            <th class="py-2.5 pr-4 font-semibold">{{ $t('compare.tiersColFromGross', { city: fromName }) }}</th>
            <th class="py-2.5 px-3 font-semibold">{{ $t('compare.tiersColFromNet', { city: fromName }) }}</th>
            <th class="py-2.5 px-3 font-semibold">{{ $t('compare.tiersColTaxPair') }}</th>
            <th class="py-2.5 px-3 font-semibold text-emerald-700 dark:text-emerald-400">{{ $t('compare.tiersColEqTo', { city: toName }) }}</th>
            <th class="py-2.5 pl-3 text-right font-semibold">{{ $t('compare.tiersColSavings') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/80 font-mono">
          <tr v-for="row in pairRows" :key="row.gross" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
            <td class="py-3 pr-4 font-semibold text-zinc-900 dark:text-white whitespace-nowrap">
              {{ formatMoney(row.gross, fromCity.currency) }}
            </td>
            <td class="py-3 px-3 text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
              {{ formatMoney(row.fromNetMo, fromCity.currency) }}
            </td>
            <td class="py-3 px-3 text-amber-600 dark:text-amber-400 whitespace-nowrap">
              {{ row.fromTaxPct }}%
            </td>
            <td class="py-3 px-3 font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              {{ formatMoney(row.eqGross, toCity.currency) }}
              <span class="text-xs text-zinc-400 font-normal ml-1">(≈ {{ formatMoney(row.eqGrossUsd, 'USD', true) }})</span>
            </td>
            <td
              class="py-3 pl-3 text-right font-semibold whitespace-nowrap"
              :class="row.fromSavingsUsd >= 0 ? 'text-zinc-900 dark:text-white' : 'text-rose-500'"
            >
              {{ formatMoney(row.fromSavingsUsd, 'USD') }}/mo
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Single-City 5-Tier Take-Home Table -->
    <div v-else class="overflow-x-auto">
      <table class="w-full text-sm text-left border-collapse">
        <thead>
          <tr class="border-b border-zinc-200 dark:border-zinc-800 text-xs uppercase tracking-wider text-zinc-500">
            <th class="py-2.5 pr-4 font-semibold">{{ $t('compare.grossAnnual') }}</th>
            <th class="py-2.5 px-3 font-semibold">{{ $t('compare.effectiveTax') }}</th>
            <th class="py-2.5 px-3 font-semibold">{{ $t('compare.netMonthly') }}</th>
            <th class="py-2.5 pl-3 text-right font-semibold">{{ $t('compare.tiersColSavings') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/80 font-mono">
          <tr v-for="row in singleRows" :key="row.gross" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
            <td class="py-3 pr-4 font-semibold text-zinc-900 dark:text-white whitespace-nowrap">
              {{ formatMoney(row.gross, fromCity.currency) }}
            </td>
            <td class="py-3 px-3 text-amber-600 dark:text-amber-400 whitespace-nowrap">
              {{ row.effTaxPct }}%
            </td>
            <td class="py-3 px-3 text-emerald-600 dark:text-emerald-400 font-semibold whitespace-nowrap">
              {{ formatMoney(row.netMonthly, fromCity.currency) }}
              <span class="text-xs text-zinc-400 font-normal ml-1">(≈ {{ formatMoney(row.netMonthlyUsd, 'USD') }})</span>
            </td>
            <td
              class="py-3 pl-3 text-right font-semibold whitespace-nowrap"
              :class="row.savingsUsd >= 0 ? 'text-zinc-900 dark:text-white' : 'text-rose-500'"
            >
              {{ formatMoney(row.savingsUsd, 'USD') }}/mo
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
