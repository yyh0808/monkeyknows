<script setup lang="ts">
const config = useRuntimeConfig()

useSeoMeta({
  title: 'Contact CityNetPay',
  description: 'Report a tax bracket update, request a new city, or inquire about API & MCP partnerships at CityNetPay.'
})

useHead({
  link: [{ rel: 'canonical', href: `${config.public.siteUrl}/contact/` }]
})
</script>

<template>
  <div class="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
    <header class="space-y-2">
      <h1 class="text-3xl font-bold text-zinc-900 dark:text-white">Contact Us</h1>
      <p class="text-zinc-600 dark:text-zinc-400">
        Spot a tax bracket update, want to request a new city, or integrating our MCP server into your AI agent? Reach out directly.
      </p>
    </header>

    <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-5">
      <div class="flex items-start gap-4">
        <div class="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600">
          <UIcon name="i-heroicons-envelope" class="w-6 h-6" />
        </div>
        <div>
          <h2 class="font-semibold text-zinc-900 dark:text-white">General &amp; Data Corrections</h2>
          <p class="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Email: <a href="mailto:contact@citynetpay.com" class="text-emerald-600 hover:underline font-mono">contact@citynetpay.com</a>
          </p>
        </div>
      </div>

      <div class="flex items-start gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
        <div class="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600">
          <UIcon name="i-heroicons-cpu-chip" class="w-6 h-6" />
        </div>
        <div>
          <h2 class="font-semibold text-zinc-900 dark:text-white">AI Agent / MCP Integration</h2>
          <p class="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Inspect our machine-readable discovery index at
            <a href="/llms.txt" target="_blank" class="text-emerald-600 hover:underline font-mono">https://citynetpay.com/llms.txt</a>
            or connect directly to <code class="font-mono text-xs bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">https://api.citynetpay.com/mcp</code>.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
