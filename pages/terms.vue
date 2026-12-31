<script setup lang="ts">
const config = useRuntimeConfig()

useSeoMeta({
  title: 'Terms of Use & Financial Disclaimer',
  description: 'Terms of service and tax/financial calculation disclaimer for CityNetPay.'
})

useHead({
  link: [{ rel: 'canonical', href: `${config.public.siteUrl}/terms/` }]
})
</script>

<template>
  <div class="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
    <header class="space-y-2">
      <h1 class="text-3xl font-bold text-zinc-900 dark:text-white">Terms of Use &amp; Disclaimer</h1>
      <p class="text-sm text-zinc-500">Last updated: December 31, 2026</p>
    </header>

    <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-6 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">1. Informational &amp; Estimation Purposes Only</h2>
        <p>
          CityNetPay (citynetpay.com) provides deterministic salary, tax, and cost-of-living estimates for general informational and comparison purposes only. Nothing on this website, REST API, or MCP server constitutes certified tax, legal, immigration, or financial advice.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">2. Accuracy &amp; Tax Law Changes</h2>
        <p>
          While we update brackets from published official sources and maintain automated unit tests, real-world tax liabilities depend on individual exemptions, equity/RSU taxation, employer benefits, municipal surcharges, and international tax treaties. Always verify final figures with a licensed tax professional.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">3. Digital PDF Reports &amp; Refund Policy</h2>
        <p>
          The Executive Relocation &amp; Offer Negotiation PDF Dossier ($9.90 USD one-time purchase) is an instantly delivered, customized digital product generated immediately upon payment verification. Because full digital access is unlocked immediately, all sales are final and non-refundable once unlocked, except in the event of verified duplicate billing or technical non-delivery (contact <a href="mailto:contact@citynetpay.com" class="text-emerald-600 hover:underline">contact@citynetpay.com</a> within 7 days for technical support).
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">4. API &amp; MCP Fair Use</h2>
        <p>
          Public REST API and remote MCP endpoints are subject to fair-use rate limiting to ensure service availability for all users and AI agents. Automated abuse or scraping that degrades service stability is prohibited.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">5. Contact</h2>
        <p>
          Questions regarding these terms may be directed to
          <a href="mailto:contact@citynetpay.com" class="text-emerald-600 hover:underline">contact@citynetpay.com</a>.
        </p>
      </section>
    </div>
  </div>
</template>
