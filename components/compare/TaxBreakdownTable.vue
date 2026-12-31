<script setup lang="ts">
import type { ComparisonResult } from '#shared/types/compare'
import { formatMoney } from '#shared/engine/compare'
import { getCityName } from '#shared/i18n/catalog'

const props = defineProps<{
  result: ComparisonResult
}>()

const { locale } = useI18n()
const fromName = computed(() => getCityName(props.result.from.city, locale.value))
const toName = computed(() => getCityName(props.result.to.city, locale.value))

const allWarnings = computed(() => [
  ...props.result.from.tax.warnings.map(w => ({ city: fromName.value, text: w })),
  ...props.result.to.tax.warnings.map(w => ({ city: toName.value, text: w }))
])
</script>

<template>
  <div class="space-y-6">
    <!-- Tax & Relocation Warnings -->
    <div
      v-if="allWarnings.length > 0"
      class="rounded-2xl border border-amber-300/60 dark:border-amber-700/50 bg-amber-50/70 dark:bg-amber-950/25 p-5"
    >
      <div class="flex items-center gap-2 text-amber-900 dark:text-amber-300 font-semibold text-sm mb-3">
        <UIcon name="i-heroicons-exclamation-triangle" class="w-5 h-5 flex-shrink-0" />
        <span>{{ $t('compare.warningsTitle') }}</span>
      </div>
      <ul class="space-y-2 text-sm text-amber-900/90 dark:text-amber-200/90">
        <li v-for="(item, idx) in allWarnings" :key="idx" class="flex gap-2">
          <span class="font-semibold flex-shrink-0">[{{ item.city }}]</span>
          <span>{{ item.text }}</span>
        </li>
      </ul>
    </div>

    <!-- Side-by-side Annual Tax Breakdown -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div
        v-for="(snap, idx) in [result.from, result.to]"
        :key="snap.city.slug + idx"
        class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6"
      >
        <div class="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 class="font-semibold text-base text-zinc-900 dark:text-white">
              {{ getCityName(snap.city, locale) }} · {{ $t('compare.taxDetailsTitle') }}
            </h3>
            <p class="text-xs text-zinc-500 mt-0.5">
              {{ snap.tax.sourceName }} ({{ snap.tax.taxYear }})
            </p>
          </div>
          <span class="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            {{ (snap.tax.effectiveTaxRate * 100).toFixed(1) }}% {{ $t('compare.effShort') }}
          </span>
        </div>

        <dl class="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm">
          <div class="py-2.5 flex justify-between">
            <dt class="text-zinc-600 dark:text-zinc-400">{{ $t('compare.grossAnnual') }}</dt>
            <dd class="font-mono font-semibold text-zinc-900 dark:text-white">
              {{ formatMoney(snap.tax.grossAnnual, snap.city.currency) }}
            </dd>
          </div>
          <div v-for="line in snap.tax.lineItems" :key="line.key" class="py-2.5 flex justify-between gap-3">
            <dt class="text-zinc-600 dark:text-zinc-400">
              <span>{{ line.label }}</span>
              <span v-if="line.note" class="block text-xs text-zinc-400">{{ line.note }}</span>
            </dt>
            <dd class="font-mono text-rose-600 dark:text-rose-400 whitespace-nowrap">
              -{{ formatMoney(line.amount, snap.city.currency) }}
            </dd>
          </div>
          <div class="py-3 flex justify-between font-semibold">
            <dt class="text-zinc-900 dark:text-white">{{ $t('compare.netAnnualMonthly') }}</dt>
            <dd class="font-mono text-emerald-600 dark:text-emerald-400 text-right">
              <div>{{ formatMoney(snap.tax.netAnnual, snap.city.currency) }}/yr</div>
              <div class="text-xs text-zinc-500">
                {{ formatMoney(snap.tax.netMonthly, snap.city.currency) }}/mo ({{ formatMoney(snap.netMonthlyUsd, 'USD') }})
              </div>
            </dd>
          </div>
        </dl>

        <!-- Monthly living cost breakdown -->
        <div class="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
          <div class="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
            {{ $t('compare.livingCost') }} ({{ snap.city.dataSourceTag }})
          </div>
          <div class="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            <div class="flex justify-between">
              <span class="text-zinc-500">{{ $t('compare.rent') }}</span>
              <span class="font-mono">{{ formatMoney(snap.expenses.rent, snap.city.currency) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-zinc-500">{{ $t('compare.groceries') }}</span>
              <span class="font-mono">{{ formatMoney(snap.expenses.groceries, snap.city.currency) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-zinc-500">{{ $t('compare.diningLife') }}</span>
              <span class="font-mono">{{ formatMoney(snap.expenses.diningAndLifestyle, snap.city.currency) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-zinc-500">{{ $t('compare.transit') }}</span>
              <span class="font-mono">{{ formatMoney(snap.expenses.transit, snap.city.currency) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-zinc-500">{{ $t('compare.utilities') }}</span>
              <span class="font-mono">{{ formatMoney(snap.expenses.utilities, snap.city.currency) }}</span>
            </div>
            <div v-if="snap.expenses.healthInsurance > 0" class="flex justify-between">
              <span class="text-zinc-500">{{ $t('compare.healthIns') }}</span>
              <span class="font-mono">{{ formatMoney(snap.expenses.healthInsurance, snap.city.currency) }}</span>
            </div>
            <div v-if="snap.expenses.childcare > 0" class="flex justify-between col-span-2 text-amber-600 dark:text-amber-400">
              <span>{{ $t('compare.childcare') }}</span>
              <span class="font-mono">{{ formatMoney(snap.expenses.childcare, snap.city.currency) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
