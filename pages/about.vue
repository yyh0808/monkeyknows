<script setup lang="ts">
const localePath = useLocalePath()

useSeoMeta({
  title: 'About CityNetPay',
  description: 'CityNetPay helps professionals, remote workers, and relocating families compare true after-tax income and real purchasing power across 24 global cities.'
})
</script>

<template>
  <div class="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
    <header class="space-y-3">
      <h1 class="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-white">About CityNetPay</h1>
      <p class="text-lg text-zinc-600 dark:text-zinc-400">
        Making international job offers and relocation decisions transparent through exact tax math and real purchasing power.
      </p>
    </header>

    <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-4 text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
      <p>
        Comparing a $165,000 offer in San Francisco against ¥12,000,000 in Tokyo or £95,000 in London against AED 380,000 in Dubai is notoriously misleading if you only look at nominal exchange rates or consumer price indexes.
      </p>
      <p>
        <strong>CityNetPay (citynetpay.com)</strong> combines published 2025/2026 national, state, and municipal tax tables, social security caps, expat regimes (such as the Dutch 30% ruling and Spanish Beckham Law), and official statistical cost-of-living baselines into a single fast, zero-friction comparison engine.
      </p>
      <p>
        Every formula runs deterministically on both our web interface and our remote Model Context Protocol (MCP) server, so both humans and AI assistants receive consistent, auditable numbers.
      </p>
      <div class="pt-4 flex flex-wrap gap-3">
        <NuxtLink :to="localePath('/')">
          <UButton color="emerald">Start Comparing Cities</UButton>
        </NuxtLink>
        <NuxtLink :to="localePath('/methodology')">
          <UButton color="gray" variant="outline">Read Methodology</UButton>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
