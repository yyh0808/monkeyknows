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

// Normalize monthly gross -> tax, social, rent, other living, savings in USD for stacked bar
function buildBarSegments(snap: ComparisonResult['from']) {
  const grossMonthlyUsd = snap.netMonthlyUsd / Math.max(0.01, 1 - snap.tax.effectiveTaxRate)
  const totalTaxUsd = Math.max(0, grossMonthlyUsd - snap.netMonthlyUsd)
  const rentShare = snap.expenses.totalMonthlyLocal > 0
    ? snap.expenses.rent / snap.expenses.totalMonthlyLocal
    : 0.5
  const rentUsd = snap.expenses.totalMonthlyUsd * rentShare
  const otherLivingUsd = Math.max(0, snap.expenses.totalMonthlyUsd - rentUsd)
  const savingsUsd = Math.max(0, snap.monthlySavingsUsd)
  const denom = Math.max(1, totalTaxUsd + rentUsd + otherLivingUsd + savingsUsd)

  return {
    grossMonthlyUsd,
    segments: [
      { key: 'tax', valueUsd: totalTaxUsd, pct: (totalTaxUsd / denom) * 100, color: 'bg-amber-500' },
      { key: 'rent', valueUsd: rentUsd, pct: (rentUsd / denom) * 100, color: 'bg-rose-500' },
      { key: 'other', valueUsd: otherLivingUsd, pct: (otherLivingUsd / denom) * 100, color: 'bg-sky-500' },
      { key: 'savings', valueUsd: savingsUsd, pct: (savingsUsd / denom) * 100, color: 'bg-emerald-500' }
    ]
  }
}

const fromBar = computed(() => buildBarSegments(props.result.from))
const toBar = computed(() => buildBarSegments(props.result.to))
const maxGrossUsd = computed(() => Math.max(fromBar.value.grossMonthlyUsd, toBar.value.grossMonthlyUsd, 1))

// 5-Year cumulative savings SVG line chart (Years 0..5)
const chartPoints = computed(() => {
  const years = [0, 1, 2, 3, 4, 5]
  const fromVals = years.map(y => Math.round(props.result.from.annualSavingsUsd * y))
  const toVals = years.map(y => Math.round(props.result.to.annualSavingsUsd * y))
  const all = [...fromVals, ...toVals, 0]
  const minVal = Math.min(...all)
  const maxVal = Math.max(...all, 1000)
  const span = Math.max(1, maxVal - minVal)

  const padL = 66
  const padR = 24
  const padT = 20
  const padB = 34
  const w = 640
  const h = 230
  const plotW = w - padL - padR
  const plotH = h - padT - padB

  const xOf = (i: number) => padL + (i / 5) * plotW
  const yOf = (v: number) => padT + plotH - ((v - minVal) / span) * plotH

  const fromLine = fromVals.map((v, i) => `${xOf(i)},${yOf(v)}`).join(' ')
  const toLine = toVals.map((v, i) => `${xOf(i)},${yOf(v)}`).join(' ')
  const zeroY = yOf(0)

  return {
    w,
    h,
    padL,
    padR,
    padT,
    padB,
    years,
    fromVals,
    toVals,
    fromLine,
    toLine,
    zeroY,
    yTicks: [minVal, Math.round((minVal + maxVal) / 2), maxVal].map(v => ({
      val: v,
      y: yOf(v),
      label: formatMoney(v, 'USD', true)
    })),
    xOf,
    yOf
  }
})
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <!-- Monthly Cash-Flow Stacked Breakdown -->
    <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6">
      <div class="flex items-center justify-between gap-2 mb-4">
        <h3 class="text-base font-semibold text-zinc-900 dark:text-white">
          {{ $t('compare.breakdownTitle') }}
        </h3>
      </div>

      <div class="space-y-6">
        <!-- From City Bar -->
        <div>
          <div class="flex justify-between text-sm mb-1.5">
            <span class="font-semibold text-zinc-900 dark:text-white">{{ fromName }}</span>
            <span class="font-mono text-zinc-600 dark:text-zinc-400">
              {{ formatMoney(fromBar.grossMonthlyUsd, 'USD') }}/mo {{ $t('compare.grossShort') }}
            </span>
          </div>
          <div class="h-9 w-full rounded-lg bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div
              class="h-full flex transition-all duration-300"
              :style="{ width: `${Math.max(15, (fromBar.grossMonthlyUsd / maxGrossUsd) * 100)}%` }"
            >
              <div
                v-for="seg in fromBar.segments"
                :key="seg.key"
                :class="seg.color"
                :style="{ width: `${seg.pct}%` }"
                class="h-full border-r border-white/20 last:border-r-0"
                :title="`${seg.key}: ${formatMoney(seg.valueUsd, 'USD')}`"
              />
            </div>
          </div>
          <div class="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400 font-mono">
            <span>{{ $t('compare.taxShort') }}: {{ formatMoney(fromBar.segments[0].valueUsd, 'USD') }}</span>
            <span>{{ $t('compare.rent') }}: {{ formatMoney(fromBar.segments[1].valueUsd, 'USD') }}</span>
            <span>{{ $t('compare.livingShort') }}: {{ formatMoney(fromBar.segments[2].valueUsd, 'USD') }}</span>
            <span :class="result.from.monthlySavingsUsd >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-500 font-semibold'">
              {{ $t('compare.saveShort') }}: {{ formatMoney(result.from.monthlySavingsUsd, 'USD') }}
            </span>
          </div>
        </div>

        <!-- To City Bar -->
        <div>
          <div class="flex justify-between text-sm mb-1.5">
            <span class="font-semibold text-zinc-900 dark:text-white">{{ toName }}</span>
            <span class="font-mono text-zinc-600 dark:text-zinc-400">
              {{ formatMoney(toBar.grossMonthlyUsd, 'USD') }}/mo {{ $t('compare.grossShort') }}
            </span>
          </div>
          <div class="h-9 w-full rounded-lg bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div
              class="h-full flex transition-all duration-300"
              :style="{ width: `${Math.max(15, (toBar.grossMonthlyUsd / maxGrossUsd) * 100)}%` }"
            >
              <div
                v-for="seg in toBar.segments"
                :key="seg.key"
                :class="seg.color"
                :style="{ width: `${seg.pct}%` }"
                class="h-full border-r border-white/20 last:border-r-0"
                :title="`${seg.key}: ${formatMoney(seg.valueUsd, 'USD')}`"
              />
            </div>
          </div>
          <div class="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400 font-mono">
            <span>{{ $t('compare.taxShort') }}: {{ formatMoney(toBar.segments[0].valueUsd, 'USD') }}</span>
            <span>{{ $t('compare.rent') }}: {{ formatMoney(toBar.segments[1].valueUsd, 'USD') }}</span>
            <span>{{ $t('compare.livingShort') }}: {{ formatMoney(toBar.segments[2].valueUsd, 'USD') }}</span>
            <span :class="result.to.monthlySavingsUsd >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-500 font-semibold'">
              {{ $t('compare.saveShort') }}: {{ formatMoney(result.to.monthlySavingsUsd, 'USD') }}
            </span>
          </div>
        </div>
      </div>

      <!-- Legend -->
      <div class="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap gap-4 text-xs text-zinc-600 dark:text-zinc-400">
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm bg-amber-500" /> {{ $t('compare.incomeTax') }} &amp; {{ $t('compare.socialSec') }}</span>
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm bg-rose-500" /> {{ $t('compare.rent') }}</span>
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm bg-sky-500" /> {{ $t('compare.otherLiving') }}</span>
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> {{ $t('compare.savings') }}</span>
      </div>
    </div>

    <!-- 5-Year Cumulative Net Savings Chart -->
    <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6">
      <div class="flex items-center justify-between gap-2 mb-3">
        <h3 class="text-base font-semibold text-zinc-900 dark:text-white">
          {{ $t('compare.fiveYearChartTitle') }}
        </h3>
        <div class="flex items-center gap-3 text-xs">
          <span class="inline-flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
            <span class="h-2.5 w-2.5 rounded-full bg-indigo-500" /> {{ fromName }}
          </span>
          <span class="inline-flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
            <span class="h-2.5 w-2.5 rounded-full bg-emerald-500" /> {{ toName }}
          </span>
        </div>
      </div>

      <svg
        :viewBox="`0 0 ${chartPoints.w} ${chartPoints.h}`"
        class="w-full h-56 overflow-visible"
        role="img"
        aria-label="5-year cumulative net savings comparison chart"
      >
        <!-- Horizontal grid lines -->
        <g v-for="t in chartPoints.yTicks" :key="t.val">
          <line
            :x1="chartPoints.padL"
            :x2="chartPoints.w - chartPoints.padR"
            :y1="t.y"
            :y2="t.y"
            class="stroke-zinc-200 dark:stroke-zinc-800"
            stroke-dasharray="3 3"
          />
          <text
            :x="chartPoints.padL - 8"
            :y="t.y + 4"
            text-anchor="end"
            class="fill-zinc-500 text-[11px] font-mono"
          >
            {{ t.label }}
          </text>
        </g>

        <!-- Zero baseline -->
        <line
          :x1="chartPoints.padL"
          :x2="chartPoints.w - chartPoints.padR"
          :y1="chartPoints.zeroY"
          :y2="chartPoints.zeroY"
          class="stroke-zinc-400 dark:stroke-zinc-600"
          stroke-width="1"
        />

        <!-- From City Line -->
        <polyline
          :points="chartPoints.fromLine"
          fill="none"
          stroke="#6366f1"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <!-- To City Line -->
        <polyline
          :points="chartPoints.toLine"
          fill="none"
          stroke="#10b981"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <!-- Data points & Year labels -->
        <g v-for="(yr, i) in chartPoints.years" :key="yr">
          <circle :cx="chartPoints.xOf(i)" :cy="chartPoints.yOf(chartPoints.fromVals[i])" r="4" fill="#6366f1" />
          <circle :cx="chartPoints.xOf(i)" :cy="chartPoints.yOf(chartPoints.toVals[i])" r="4" fill="#10b981" />
          <text
            :x="chartPoints.xOf(i)"
            :y="chartPoints.h - 8"
            text-anchor="middle"
            class="fill-zinc-500 text-[11px] font-mono"
          >
            Y{{ yr }}
          </text>
        </g>
      </svg>

      <div class="mt-2 flex justify-between text-xs font-mono text-zinc-600 dark:text-zinc-400">
        <span>{{ fromName }} 5Y: <strong class="text-indigo-600 dark:text-indigo-400">{{ formatMoney(result.from.fiveYearSavingsUsd, 'USD') }}</strong></span>
        <span>{{ toName }} 5Y: <strong class="text-emerald-600 dark:text-emerald-400">{{ formatMoney(result.to.fiveYearSavingsUsd, 'USD') }}</strong></span>
      </div>
    </div>
  </div>
</template>
