<script setup lang="ts">
const localePath = useLocalePath()
</script>

<template>
  <footer class="border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 mt-16 print:hidden">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        <div>
          <NuxtLink :to="localePath('/')" class="flex items-center gap-2 font-bold text-lg text-zinc-900 dark:text-white mb-3">
            <img
              :src="$colorMode.value === 'dark' ? '/logo-dark.png' : '/logo-light.png'"
              alt="CityNetPay"
              width="28"
              height="28"
              class="h-7 w-7 rounded-md object-contain"
            >
            <span class="font-mono">CityNetPay</span>
          </NuxtLink>
          <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {{ $t('footer.tagline') }}
          </p>
        </div>

        <div>
          <h3 class="font-semibold text-sm text-zinc-900 dark:text-white mb-3">{{ $t('footer.corridors') }}</h3>
          <ul class="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
            <li><NuxtLink :to="localePath('/compare/san-francisco-vs-tokyo')" class="hover:text-emerald-600">San Francisco vs Tokyo</NuxtLink></li>
            <li><NuxtLink :to="localePath('/compare/london-vs-dubai')" class="hover:text-emerald-600">London vs Dubai</NuxtLink></li>
            <li><NuxtLink :to="localePath('/compare/shanghai-vs-singapore')" class="hover:text-emerald-600">Shanghai vs Singapore</NuxtLink></li>
            <li><NuxtLink :to="localePath('/compare/new-york-vs-austin')" class="hover:text-emerald-600">New York vs Austin</NuxtLink></li>
            <li><NuxtLink :to="localePath('/compare/london-vs-zurich')" class="hover:text-emerald-600">London vs Zurich</NuxtLink></li>
          </ul>
        </div>

        <div>
          <h3 class="font-semibold text-sm text-zinc-900 dark:text-white mb-3">{{ $t('footer.resources') }}</h3>
          <ul class="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
            <li><NuxtLink :to="localePath('/roles')" class="hover:text-emerald-600">Salaries by Job Role (20)</NuxtLink></li>
            <li><NuxtLink to="/companies/" class="hover:text-emerald-600">Top 5,000 US H-1B Employers</NuxtLink></li>
            <li><NuxtLink to="/sponsors/" class="hover:text-emerald-600">Visa Sponsor CSV Builder</NuxtLink></li>
            <li><NuxtLink to="/uk-sponsors/" class="hover:text-emerald-600">UK Visa Sponsors (126k+)</NuxtLink></li>
            <li><NuxtLink to="/uk-sponsors/changes/" class="hover:text-emerald-600">UK Risk Watchlist & Diffs</NuxtLink></li>
            <li><NuxtLink to="/compare-offers/" class="hover:text-emerald-600">Tech Offer PK Comparator</NuxtLink></li>
            <li><NuxtLink to="/us-salaries/" class="hover:text-emerald-600">US Salaries by State (100)</NuxtLink></li>
            <li><NuxtLink to="/pricing/" class="hover:text-emerald-600 font-semibold text-emerald-700 dark:text-emerald-400">Pricing & Pro API</NuxtLink></li>
            <li><NuxtLink :to="localePath('/guides')" class="hover:text-emerald-600">2026 Relocation Guides</NuxtLink></li>
            <li><NuxtLink :to="localePath('/methodology')" class="hover:text-emerald-600">{{ $t('footer.methodology') }}</NuxtLink></li>
            <li><NuxtLink :to="localePath('/about')" class="hover:text-emerald-600">{{ $t('footer.about') }}</NuxtLink></li>
            <li><a href="/llms.txt" target="_blank" class="hover:text-emerald-600">{{ $t('footer.llmsTxt') }}</a></li>
            <li><a href="https://glama.ai/mcp/connectors/com.citynetpay/salary-calculator" target="_blank" rel="noopener" class="hover:text-emerald-600">MCP Connector (Glama)</a></li>
            <li><a href="/sitemap.xml" target="_blank" class="hover:text-emerald-600">Sitemap XML</a></li>
            <li><NuxtLink :to="localePath('/contact')" class="hover:text-emerald-600">{{ $t('footer.contact') }}</NuxtLink></li>
          </ul>
        </div>

        <div>
          <h3 class="font-semibold text-sm text-zinc-900 dark:text-white mb-3">{{ $t('footer.legal') }}</h3>
          <ul class="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
            <li><NuxtLink :to="localePath('/privacy')" class="hover:text-emerald-600">{{ $t('footer.privacy') }}</NuxtLink></li>
            <li><NuxtLink :to="localePath('/terms')" class="hover:text-emerald-600">{{ $t('footer.terms') }}</NuxtLink></li>
          </ul>
        </div>
      </div>

      <div class="pt-6 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-zinc-500">
        <p>© {{ new Date().getFullYear() }} CityNetPay (citynetpay.com). {{ $t('footer.rights') }}</p>
        <p>Not FCA / tax / immigration advice · Sources: IRS, HMRC, BMF, DGFiP, IRAS, NTA, World Bank ICP, OECD</p>
      </div>
    </div>
  </footer>
</template>
