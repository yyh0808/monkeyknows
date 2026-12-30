<script setup lang="ts">
import { FX_RATES } from '#shared/engine/compare'

useSeoMeta({
  title: 'Methodology, Tax Sources & Open Data',
  description: 'How CityNetPay calculates deterministic after-tax salaries, social security caps, and city purchasing power across 13 tax jurisdictions and 24 global cities.'
})
</script>

<template>
  <div class="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-10">
    <header class="space-y-3">
      <h1 class="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-white">
        Methodology &amp; Official Data Sources
      </h1>
      <p class="text-base text-zinc-600 dark:text-zinc-400">
        CityNetPay is built on deterministic, open-source-verifiable tax formulas and official statistical baselines—never black-box AI guesses or unverified anonymous crowdsourcing.
      </p>
    </header>

    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4">
      <h2 class="text-xl font-semibold text-zinc-900 dark:text-white">1. Core Purchasing Power Formula</h2>
      <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
        For each city, we first compute exact annual and monthly net take-home pay using published progressive income tax schedules, standard deductions, local/state/cantonal taxes, and capped mandatory employee social contributions. Next, we subtract realistic monthly living expenses (rent, groceries, dining, transit, utilities, and optional private health insurance or childcare) tailored to your household profile.
      </p>
      <div class="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-4 font-mono text-xs sm:text-sm text-zinc-800 dark:text-zinc-200">
        Monthly Net Savings (USD) = FX_USD(Net Monthly Pay - Monthly Living Expenses)<br>
        Equivalent Gross Salary = BinarySearch(Target Gross ⇒ Target Monthly Savings USD = Source Monthly Savings USD)
      </div>
    </section>

    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4">
      <h2 class="text-xl font-semibold text-zinc-900 dark:text-white">2. Official Tax &amp; Cost-of-Living References</h2>
      <ul class="space-y-2 text-sm text-zinc-600 dark:text-zinc-400 list-disc pl-5">
        <li><strong>Tax Schedules (2025/2026)</strong>: US IRS, California FTB, NY Dept. of Taxation, CRA Canada, UK HMRC, Germany BMF (§32a EStG), Netherlands Belastingdienst, Swiss FTA, Spain Agencia Tributaria, UAE FTA, Singapore IRAS, Japan NTA, Korea NTS, Australia ATO, China STA, Hong Kong IRD.</li>
        <li><strong>Cost-of-Living Baselines</strong>: World Bank International Comparison Program (ICP), OECD Comparative Price Levels, Eurostat HICP, and US BEA Regional Price Parities—paired with interactive rent sliders so you can plug in your exact neighborhood quote.</li>
        <li><strong>Exchange Rates</strong>: ECB / Frankfurter open reference rates (latest snapshot: <span class="font-mono">{{ FX_RATES.updatedAt }}</span>).</li>
      </ul>
    </section>

    <section class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4">
      <h2 class="text-xl font-semibold text-zinc-900 dark:text-white">3. AI Agent &amp; Remote MCP Access</h2>
      <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
        AI assistants frequently hallucinate international tax brackets, social security caps, and local resident taxes. CityNetPay exposes our exact deterministic TypeScript engine via REST JSON API and a stateless remote Model Context Protocol (MCP) endpoint:
      </p>
      <div class="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-4 font-mono text-xs space-y-1 text-zinc-800 dark:text-zinc-200">
        <div>Discovery: https://citynetpay.com/llms.txt</div>
        <div>REST API:  POST https://api.citynetpay.com/api/v1/compare</div>
        <div>MCP URL:   POST https://api.citynetpay.com/mcp</div>
      </div>
    </section>

    <section class="rounded-2xl border border-amber-300/60 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20 p-6 space-y-2">
      <h2 class="text-base font-semibold text-amber-900 dark:text-amber-300">Disclaimer</h2>
      <p class="text-sm text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
        All calculations are deterministic estimates based on standard salaried employment assumptions and published tax tables for educational and relocation-planning purposes only. Actual tax liability depends on personal deductions, stock options/RSUs, bilateral tax treaties, marital filing rules, and local surcharges. Always consult a qualified cross-border tax advisor before making legal or financial commitments.
      </p>
    </section>
  </div>
</template>
