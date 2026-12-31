<script setup lang="ts">
const config = useRuntimeConfig()

useSeoMeta({
  title: 'Privacy Policy',
  description: 'CityNetPay privacy policy covering client-side salary calculations, Google Analytics, Google AdSense advertising cookies, and affiliate disclosures.'
})

useHead({
  link: [{ rel: 'canonical', href: `${config.public.siteUrl}/privacy/` }]
})
</script>

<template>
  <div class="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
    <header class="space-y-2">
      <h1 class="text-3xl font-bold text-zinc-900 dark:text-white">Privacy Policy</h1>
      <p class="text-sm text-zinc-500">Last updated: December 31, 2026</p>
    </header>

    <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-6 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">1. Client-Side Calculation Privacy</h2>
        <p>
          All interactive salary, tax, and rent inputs entered on CityNetPay run locally inside your browser. We do not store, sell, or log your personal salary inputs on our servers during normal website usage.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">2. Analytics, Cookies &amp; Google AdSense</h2>
        <p>
          We may use aggregate web analytics (such as Google Analytics 4) to measure page performance and prioritize new cities. When Google AdSense is active, third-party vendors including Google use cookies (such as the DoubleClick cookie) to serve ads based on your prior visits to CityNetPay or other websites.
        </p>
        <p>
          You may opt out of personalized advertising at any time via
          <a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer" class="text-emerald-600 hover:underline">Google Ad Settings</a>
          or by visiting
          <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" class="text-emerald-600 hover:underline">aboutads.info</a>.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">3. Affiliate Disclosures</h2>
        <p>
          Certain city comparison pages include clearly labeled partner recommendations for international relocation services (such as Wise multi-currency transfers, SafetyWing expat health coverage, Remitly, or Airalo travel eSIMs). Clicking an affiliate link may earn CityNetPay a referral commission at no extra cost to you. Partner websites operate under their own privacy policies.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">4. GDPR, CCPA &amp; Contact</h2>
        <p>
          Visitors from the EEA, UK, and California have the right to request access, correction, or deletion of any personal information directly submitted to us (for example, via email inquiries). Contact us at
          <a href="mailto:contact@citynetpay.com" class="text-emerald-600 hover:underline">contact@citynetpay.com</a>.
        </p>
      </section>
    </div>
  </div>
</template>
