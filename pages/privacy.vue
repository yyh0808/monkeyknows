<script setup lang="ts">
const config = useRuntimeConfig()

useSeoMeta({
  title: 'Privacy Policy (UK GDPR & PECR)',
  description: 'CityNetPay UK GDPR & Data Protection Act 2018 privacy policy covering browser-side salary calculations, Stripe billing, Google Analytics, Google AdSense cookies, and ICO rights.'
})

useHead({
  link: [{ rel: 'canonical', href: `${config.public.siteUrl}/privacy/` }]
})
</script>

<template>
  <div class="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
    <header class="space-y-2">
      <h1 class="text-3xl font-bold text-zinc-900 dark:text-white">Privacy Policy (UK GDPR &amp; PECR)</h1>
      <p class="text-sm text-zinc-500">Last updated: December 31, 2026</p>
    </header>

    <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-6 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">1. Data Controller &amp; Client-Side Calculation Privacy</h2>
        <p>
          <strong>{{ config.public.companyName }}</strong><template v-if="config.public.companyNumber"> (UK Company No. <span class="font-mono">{{ config.public.companyNumber }}</span>)</template>,
          registered in {{ config.public.companyAddress }}, is the Data Controller under the <strong>UK General Data Protection Regulation (UK GDPR)</strong> and the <strong>Data Protection Act 2018</strong>.
        </p>
        <p>
          All interactive salary, tax, and rent inputs entered on CityNetPay run locally inside your browser. We do not store, sell, or log your personal salary figures on our servers during free web calculator usage.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">2. What Data We Process &amp; Lawful Bases (UK GDPR Art. 6)</h2>
        <ul class="list-disc pl-5 space-y-1.5">
          <li><strong>Payment &amp; Billing Data (Lawful Basis: Performance of a Contract &amp; Legal Obligation):</strong> When you purchase a PDF Dossier or Pro Agency subscription, payment card details, billing address, and email are processed directly by <strong>Stripe</strong>. We never see or store full card numbers. Billing records are retained for up to <strong>6 years</strong> as required by UK HMRC and Companies Act 2006 statutory accounting rules.</li>
          <li><strong>Anti-Fraud &amp; Edge Security Signals (Lawful Basis: Legitimate Interests):</strong> To prevent card-testing fraud and DDoS abuse, our Cloudflare edge layer evaluates country code, network ASN, and a one-way cryptographic hash of IP address at checkout without storing raw IP addresses in application databases.</li>
          <li><strong>Analytics &amp; Advertising Cookies (Lawful Basis: Consent / Legitimate Interests under PECR):</strong> We may use aggregate analytics (Google Analytics 4) and third-party display advertising (Google AdSense). Third-party vendors including Google use cookies (such as the DoubleClick cookie) to serve ads based on prior visits to this or other websites. You may opt out of personalized ads via
            <a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer" class="text-emerald-600 hover:underline">Google Ad Settings</a>
            or <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" class="text-emerald-600 hover:underline">aboutads.info</a>.
          </li>
        </ul>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">3. International Data Transfers &amp; Sub-Processors</h2>
        <p>
          Our core infrastructure sub-processors are <strong>Cloudflare</strong> (global edge hosting &amp; security) and <strong>Stripe</strong> (payment processing). Where personal data is transferred outside the UK/EEA, transfers rely on UK International Data Transfer Agreements (IDTA), EU Standard Contractual Clauses (SCCs), or UK adequacy regulations.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">4. Affiliate Disclosures</h2>
        <p>
          Certain city comparison and guide pages include clearly labeled partner recommendations for cross-border relocation services (such as Wise, SafetyWing, or Airalo). Clicking a partner link may earn CityNetPay a referral commission at no extra cost to you. Partner websites operate under their own privacy policies.
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">5. Your Rights &amp; UK ICO Complaints</h2>
        <p>
          Under UK GDPR (and EU GDPR / CCPA where applicable), you have the right to access, rectify, erase, restrict, or port your personal data, and to withdraw consent at any time. To exercise your rights, email
          <a href="mailto:contact@citynetpay.com" class="text-emerald-600 hover:underline">contact@citynetpay.com</a>.
        </p>
        <p>
          If you are in the UK and believe we have not resolved a data protection concern, you have the right to lodge a complaint with the <strong>Information Commissioner’s Office (ICO)</strong> at
          <a href="https://ico.org.uk/" target="_blank" rel="noopener noreferrer" class="text-emerald-600 hover:underline">https://ico.org.uk/</a>.
        </p>
      </section>
    </div>
  </div>
</template>
