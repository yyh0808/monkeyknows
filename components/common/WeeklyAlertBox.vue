<script setup lang="ts">
const props = withDefaults(defineProps<{
  defaultFocus?: 'us-h1b' | 'uk-sponsors' | 'fx-relocation' | 'all'
  sourcePage?: string
  heading?: string
  subtitle?: string
}>(), {
  defaultFocus: 'all',
  sourcePage: '/',
  heading: 'Free Weekly Visa Sponsor & Salary Drop Alert',
  subtitle: 'Not ready to buy yet? Get newly licensed UK Home Office sponsors, US DOL high-pay PERM companies & major FX swings every Monday—zero spam, unsubscribe anytime.'
})

const config = useRuntimeConfig()
const apiUrl = String(config.public.workerApiUrl || 'https://api.citynetpay.com').replace(/\/$/, '')

const email = ref('')
const focus = ref(props.defaultFocus)
const loading = ref(false)
const successMsg = ref('')
const errorMsg = ref('')

async function submitAlert() {
  errorMsg.value = ''
  successMsg.value = ''
  if (!email.value.trim()) {
    errorMsg.value = 'Please enter your email address.'
    return
  }
  loading.value = true
  try {
    const res = await fetch(`${apiUrl}/api/v1/alerts/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.value.trim(),
        focus: focus.value,
        sourcePage: props.sourcePage
      })
    })
    const data = await res.json() as { subscribed?: boolean; message?: string; error?: string }
    if (!res.ok || !data.subscribed) {
      errorMsg.value = data.error || 'Could not subscribe right now.'
      return
    }
    successMsg.value = data.message || 'Subscribed! Watch your inbox every Monday.'
    email.value = ''
    if (import.meta.client) {
      const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag
      if (typeof gtag === 'function') {
        gtag('event', 'generate_lead', { lead_type: 'weekly_alert', focus: focus.value, source_page: props.sourcePage })
      }
    }
  } catch (err: any) {
    errorMsg.value = err?.message || 'Network error.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 p-6 sm:p-7 space-y-4">
    <div class="space-y-1">
      <div class="text-xs font-mono uppercase tracking-wider font-bold text-emerald-700 dark:text-emerald-400">
        Free Weekly Data Digest · Powered by Official GOV.UK & US DOL Diffs
      </div>
      <h3 class="text-lg font-bold text-zinc-900 dark:text-white">{{ heading }}</h3>
      <p class="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">{{ subtitle }}</p>
    </div>

    <form class="flex flex-col sm:flex-row gap-2.5 max-w-2xl" @submit.prevent="submitAlert">
      <input
        v-model="email"
        type="email"
        required
        placeholder="you@domain.com"
        class="flex-1 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3.5 py-2.5 text-sm"
      >
      <select
        v-model="focus"
        class="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2.5 text-xs font-medium"
      >
        <option value="all">All US + UK + FX</option>
        <option value="us-h1b">US H-1B & PERM</option>
        <option value="uk-sponsors">UK Skilled Worker</option>
        <option value="fx-relocation">Relocation & FX</option>
      </select>
      <button
        type="submit"
        :disabled="loading"
        class="px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-emerald-600 hover:bg-zinc-800 dark:hover:bg-emerald-700 text-white font-semibold text-sm disabled:opacity-60 shrink-0"
      >
        {{ loading ? 'Saving...' : 'Get Weekly Alert' }}
      </button>
    </form>

    <p v-if="successMsg" class="text-xs font-medium text-emerald-700 dark:text-emerald-400">✓ {{ successMsg }}</p>
    <p v-if="errorMsg" class="text-xs font-medium text-red-600 dark:text-red-400">{{ errorMsg }}</p>
  </section>
</template>
