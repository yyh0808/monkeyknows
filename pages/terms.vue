<script setup lang="ts">
const config = useRuntimeConfig()

useSeoMeta({
  title: 'Terms of Use, UK Digital Refund Policy & Regulatory Disclaimer',
  description: 'Terms of service, UK Consumer Contracts Regulations 2013 (Reg. 37) digital refund terms, FCA/tax non-advice disclaimer, and governing law for CityNetPay.'
})

useHead({
  link: [{ rel: 'canonical', href: `${config.public.siteUrl}/terms/` }]
})
</script>

<template>
  <div class="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
    <header class="space-y-2">
      <h1 class="text-3xl font-bold text-zinc-900 dark:text-white">Terms of Use, Refund Policy &amp; Regulatory Disclaimer</h1>
      <p class="text-sm text-zinc-500">Last updated: December 31, 2026 · Governing Law: England and Wales</p>
    </header>

    <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-6 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">1. Operator &amp; Scope</h2>
        <p>
          CityNetPay (<span class="font-mono">citynetpay.com</span> and <span class="font-mono">api.citynetpay.com</span>) is operated by
          <strong>{{ config.public.companyName }}</strong><template v-if="config.public.companyNumber"> (UK Company No. <span class="font-mono">{{ config.public.companyNumber }}</span>)</template>,
          registered in {{ config.public.companyAddress }}. By accessing this website, API, MCP server, or purchasing any digital report or subscription, you agree to these Terms.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">2. No Regulated Financial, Tax, Legal, or Immigration Advice (UK FCA / OISC Notice)</h2>
        <p>
          All salary, tax, social security, exchange-rate, and cost-of-living outputs provided by CityNetPay are <strong>general educational estimates</strong> generated from published statutory schedules for comparison and planning purposes only.
        </p>
        <ul class="list-disc pl-5 space-y-1">
          <li>CityNetPay is <strong>not authorised or regulated by the UK Financial Conduct Authority (FCA)</strong> and does not provide regulated financial or investment advice under the Financial Services and Markets Act 2000 (FSMA).</li>
          <li>CityNetPay does not provide chartered tax advice (HMRC/ICAEW/IRS), legal advice, or regulated immigration advice (OISC).</li>
          <li>Actual tax liabilities depend on individual residency status, split-year treatment, bilateral double-taxation treaties, RSU/equity vesting rules, student loans, and personal allowances. Always consult a qualified tax advisor before making employment, tax, or relocation commitments.</li>
        </ul>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">3. Digital Products, Immediate Delivery &amp; UK Cancellation Waiver (CCR 2013 Reg. 37)</h2>
        <p>
          Payments are securely processed by <strong>Stripe</strong>. Prices are displayed in USD (applicable VAT or sales tax is calculated where legally required).
        </p>
        <ul class="list-disc pl-5 space-y-1.5">
          <li><strong>One-Time Digital Products ($9.90 Single PDF Dossier &amp; $19.90 30-Day Multi-Offer Pass):</strong> Full digital content is unlocked immediately upon payment confirmation. Under <strong>Regulation 37 of the UK Consumer Contracts (Information, Cancellation and Additional Charges) Regulations 2013</strong> (and equivalent EU Consumer Rights Directive rules), by ticking the pre-checkout consent box and completing payment you expressly request immediate digital performance and acknowledge that you waive your statutory 14-day right to cancel once access is unlocked.</li>
          <li><strong>Statutory Rights (UK Consumer Rights Act 2015):</strong> Nothing in these Terms affects your statutory rights regarding faulty or undelivered digital content. In the event of verified duplicate billing or technical non-delivery that we cannot resolve, contact <a href="mailto:contact@citynetpay.com" class="text-emerald-600 hover:underline">contact@citynetpay.com</a> within 14 days for immediate resolution or a full refund.</li>
          <li><strong>Pro Agency Monthly Subscription ($49/month, B2B):</strong> Automatically renews monthly until cancelled. You may cancel at any time before your next billing date via Stripe or by emailing <a href="mailto:contact@citynetpay.com" class="text-emerald-600 hover:underline">contact@citynetpay.com</a>; access continues through the end of the paid billing cycle with no partial-month refunds.</li>
        </ul>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">4. Anti-Fraud, Sanctions &amp; Fair Use</h2>
        <p>
          To protect payment integrity and prevent card-testing abuse, checkout access is restricted from OFAC/UK-sanctioned territories, automated proxy/datacenter networks, and high-risk traffic patterns. Public REST API, MCP, and embeddable widgets are subject to fair-use rate limits; scraping, automated abuse, or removing attribution without an active Pro Agency license is prohibited.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">5. Limitation of Liability</h2>
        <p>
          To the fullest extent permitted by English law, CityNetPay excludes liability for indirect or consequential financial losses (including salary negotiation outcomes, tax assessments, or currency fluctuations) arising from reliance on estimation outputs. Nothing limits liability for fraud, fraudulent misrepresentation, or any liability that cannot lawfully be excluded under English law.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">6. Governing Law &amp; Contact</h2>
        <p>
          These Terms are governed by the laws of <strong>England and Wales</strong>, and disputes are subject to the jurisdiction of the courts of England and Wales (without depriving UK/EU consumers of mandatory local consumer protections). For billing, cancellation, or legal notices, email
          <a href="mailto:contact@citynetpay.com" class="text-emerald-600 hover:underline">contact@citynetpay.com</a>.
        </p>
      </section>
    </div>
  </div>
</template>
