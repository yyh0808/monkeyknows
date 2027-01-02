import { defineNuxtConfig } from 'nuxt/config'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { resolve } from 'path'

const ACTIVE_LOCALES = ['en', 'ja', 'de', 'fr', 'es', 'ko', 'zh']
const GUIDE_SLUGS = [
  'best-cities-for-tech-savings-2026',
  'us-zero-income-tax-states-2026',
  'europe-expat-tax-regimes-2026',
  'uk-100k-tax-trap-and-relocation-2026',
  'moving-to-japan-year-2-resident-tax-2026',
  'singapore-vs-hong-kong-vs-dubai-tax-2026',
  'germany-vs-switzerland-salary-2026',
  'canada-vs-us-tech-salary-2026',
  'australia-vs-uk-vs-singapore-2026',
  'remote-worker-salary-geo-arbitrage-2026'
]

function getPrerenderRoutes(): string[] {
  const baseRoutes = ['/', '/about', '/methodology', '/privacy', '/terms', '/contact', '/pricing', '/guides', '/roles', '/companies', '/compare-offers', '/us-salaries', '/sponsors', '/uk-sponsors', '/uk-sponsors/changes']
  const ukCities = ['london', 'manchester', 'birmingham', 'edinburgh', 'cambridge', 'oxford', 'bristol', 'leeds', 'glasgow', 'reading', 'milton-keynes', 'sheffield', 'liverpool', 'belfast', 'cardiff']
  for (const uc of ukCities) {
    baseRoutes.push(`/uk-sponsors/${uc}`)
  }
  const marqueePairs = [
    ['openai-opco', 'anthropic'], ['openai-opco', 'google'], ['anthropic', 'google'],
    ['openai-opco', 'meta-platforms'], ['anthropic', 'meta-platforms'], ['openai-opco', 'nvidia'],
    ['anthropic', 'nvidia'], ['openai-opco', 'databricks'], ['databricks', 'snowflake'],
    ['nvidia', 'databricks'], ['google', 'meta-platforms'], ['google', 'apple'],
    ['google', 'microsoft'], ['google', 'amazon-com-services'], ['google', 'nvidia'],
    ['meta-platforms', 'apple'], ['meta-platforms', 'nvidia'], ['meta-platforms', 'amazon-com-services'],
    ['meta-platforms', 'netflix'], ['apple', 'nvidia'], ['apple', 'microsoft'],
    ['microsoft', 'amazon-com-services'], ['amazon-com-services', 'nvidia'], ['amazon-com-services', 'netflix'],
    ['netflix', 'google'], ['netflix', 'apple'], ['salesforce', 'google'],
    ['tesla', 'nvidia'], ['tiktok', 'meta-platforms'], ['uber-technologies', 'doordash'],
    ['stripe', 'coinbase'], ['stripe', 'block'], ['stripe', 'google'],
    ['stripe', 'databricks'], ['figma', 'stripe'], ['figma', 'airbnb'],
    ['palantir-technologies', 'google'], ['palantir-technologies', 'openai-opco'],
    ['jpmorgan-chase', 'goldman-sachs-and'], ['citadel-securities-americas-services', 'openai-opco']
  ]
  for (const [a, b] of marqueePairs) {
    baseRoutes.push(`/company-vs/${a}-vs-${b}`)
  }
  for (const g of GUIDE_SLUGS) {
    baseRoutes.push(`/guides/${g}`)
  }
  for (const loc of ACTIVE_LOCALES) {
    if (loc !== 'en') {
      baseRoutes.push(`/${loc}`, `/${loc}/about`, `/${loc}/methodology`, `/${loc}/guides`, `/${loc}/roles`)
      for (const g of GUIDE_SLUGS) {
        baseRoutes.push(`/${loc}/guides/${g}`)
      }
    }
  }
  try {
    const pairsPath = resolve(process.cwd(), 'shared/data/city-pairs.json')
    const citiesPath = resolve(process.cwd(), 'shared/data/cities.json')
    const rolesPath = resolve(process.cwd(), 'shared/data/role-benchmarks.json')
    const companiesPath = resolve(process.cwd(), 'shared/data/company-salaries.json')
    const occupationsPath = resolve(process.cwd(), 'shared/data/us-occupations.json')
    if (existsSync(occupationsPath)) {
      const occDoc = JSON.parse(readFileSync(occupationsPath, 'utf-8')) as { occupations: Array<{ slug: string }> }
      for (const o of occDoc.occupations || []) {
        if (o.slug) baseRoutes.push(`/us-salaries/${o.slug}`)
      }
    }
    if (existsSync(companiesPath)) {
      const compDoc = JSON.parse(readFileSync(companiesPath, 'utf-8')) as { companies: Array<string[] | { slug: string }> }
      // Prerender Top 100 marquee brands statically; remaining 2,400 companies render via CDN-cached edge SSR (s-maxage=86400, 0 KV!)
      for (const comp of (compDoc.companies || []).slice(0, 100)) {
        const slug = Array.isArray(comp) ? comp[0] : comp.slug
        if (slug) baseRoutes.push(`/company/${slug}`)
      }
    }
    if (existsSync(rolesPath)) {
      const rolesDoc = JSON.parse(readFileSync(rolesPath, 'utf-8')) as { roles: Array<{ slug: string }> }
      for (const r of rolesDoc.roles || []) {
        for (const loc of ACTIVE_LOCALES) {
          const prefix = loc === 'en' ? '' : `/${loc}`
          baseRoutes.push(`${prefix}/role/${r.slug}`)
        }
      }
    }
    if (existsSync(pairsPath)) {
      const pairs = JSON.parse(readFileSync(pairsPath, 'utf-8')) as Array<{ from: string; to: string }>
      for (const p of pairs) {
        for (const loc of ACTIVE_LOCALES) {
          const prefix = loc === 'en' ? '' : `/${loc}`
          baseRoutes.push(`${prefix}/compare/${p.from}-vs-${p.to}`)
        }
      }
    }
    if (existsSync(citiesPath)) {
      const cities = JSON.parse(readFileSync(citiesPath, 'utf-8')) as Array<{ slug: string }>
      for (const c of cities) {
        for (const loc of ACTIVE_LOCALES) {
          const prefix = loc === 'en' ? '' : `/${loc}`
          baseRoutes.push(`${prefix}/city/${c.slug}`)
        }
      }
    }
  } catch (e) {
    console.warn('[Nuxt Config] Failed to load prerender routes:', e)
  }
  return baseRoutes
}

export default defineNuxtConfig({
  alias: {
    '#shared': resolve(process.cwd(), 'shared')
  },
  hooks: {
    'build:before': () => {
      const tsconfigAppPath = resolve(process.cwd(), '.nuxt/tsconfig.app.json')
      const tsconfigApp = {
        extends: './tsconfig.json',
        compilerOptions: {
          composite: true,
          types: []
        },
        include: ['../**/*', '../.nuxt/nuxt.d.ts'],
        exclude: ['../node_modules', '../.nuxt', '../dist', '../worker']
      }

      const tsconfigNodePath = resolve(process.cwd(), '.nuxt/tsconfig.node.json')
      const tsconfigNode = {
        extends: './tsconfig.server.json',
        compilerOptions: {
          composite: true,
          types: ['node']
        },
        include: ['../**/*.config.*', '../.nuxt/**/*'],
        exclude: ['../node_modules', '../dist', '../worker']
      }

      const tsconfigSharedPath = resolve(process.cwd(), '.nuxt/tsconfig.shared.json')
      const tsconfigShared = {
        compilerOptions: {
          target: 'ES2020',
          module: 'ESNext',
          moduleResolution: 'bundler',
          strict: true,
          jsx: 'preserve',
          esModuleInterop: true,
          skipLibCheck: true,
          forceConsistentCasingInFileNames: true
        }
      }

      try {
        writeFileSync(tsconfigAppPath, JSON.stringify(tsconfigApp, null, 2))
        writeFileSync(tsconfigNodePath, JSON.stringify(tsconfigNode, null, 2))
        writeFileSync(tsconfigSharedPath, JSON.stringify(tsconfigShared, null, 2))
      } catch (e) {
        console.warn('[Nuxt Hook] Failed to create tsconfig files:', e)
      }
    }
  },
  app: {
    head: {
      titleTemplate: '%s | CityNetPay',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#10b981' },
        { name: 'application-name', content: 'CityNetPay' },
        { name: 'apple-mobile-web-app-title', content: 'CityNetPay' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { property: 'og:site_name', content: 'CityNetPay' },
        { property: 'og:type', content: 'website' },
        { property: 'og:image', content: 'https://citynetpay.com/og-image.png' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'CityNetPay — Global After-Tax Salary & Relocation Purchasing Power' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:image', content: 'https://citynetpay.com/og-image.png' }
      ],
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/site.webmanifest' }
      ]
    }
  },
  ssr: true,
  nitro: {
    preset: 'cloudflare-pages',
    compatibilityDate: '2024-09-23',
    output: {
      dir: 'dist',
      publicDir: 'dist'
    },
    cloudflare: {
      pages: {
        routes: {
          include: ['/*'],
          exclude: [
            '/_fonts/*',
            '/_nuxt/*',
            '/sitemap.xml',
            '/sitemap-*.xml',
            '/robots.txt',
            '/ads.txt',
            '/7c8f4a2e9b1d4e6f8a3c5d7e9f1a2b3c.txt',
            '/.well-known/*',
            '/llms.txt',
            '/llms-full.txt',
            '/favicon.ico',
            '/favicon-*.png',
            '/apple-touch-icon.png',
            '/icon-*.png',
            '/logo-*.png',
            '/og-image.png',
            '/site.webmanifest',
            '/',
            '/about',
            '/about/*',
            '/methodology',
            '/methodology/*',
            '/privacy',
            '/privacy/*',
            '/terms',
            '/terms/*',
            '/contact',
            '/contact/*',
            '/pricing',
            '/city/*',
            '/guides',
            '/guides/*',
            '/roles',
            '/role/*',
            '/companies',
            '/compare-offers',
            '/sponsors',
            '/uk-sponsors',
            '/uk-sponsors/*',
            '/us-salaries',
            '/us-salaries/*',
            '/ja',
            '/ja/about',
            '/ja/methodology',
            '/ja/guides',
            '/ja/guides/*',
            '/ja/roles',
            '/ja/role/*',
            '/ja/city/*',
            '/de',
            '/de/about',
            '/de/methodology',
            '/de/guides',
            '/de/guides/*',
            '/de/roles',
            '/de/role/*',
            '/de/city/*',
            '/fr',
            '/fr/about',
            '/fr/methodology',
            '/fr/guides',
            '/fr/guides/*',
            '/fr/roles',
            '/fr/role/*',
            '/fr/city/*',
            '/es',
            '/es/about',
            '/es/methodology',
            '/es/guides',
            '/es/guides/*',
            '/es/roles',
            '/es/role/*',
            '/es/city/*',
            '/ko',
            '/ko/about',
            '/ko/methodology',
            '/ko/guides',
            '/ko/guides/*',
            '/ko/roles',
            '/ko/role/*',
            '/ko/city/*',
            '/zh',
            '/zh/about',
            '/zh/methodology',
            '/zh/guides',
            '/zh/guides/*',
            '/zh/roles',
            '/zh/role/*',
            '/zh/city/*'
          ]
        }
      }
    },
    prerender: {
      crawlLinks: false,
      routes: getPrerenderRoutes()
    }
  },
  routeRules: {
    '/': { prerender: true },
    '/about': { prerender: true },
    '/methodology': { prerender: true },
    '/privacy': { prerender: true },
    '/terms': { prerender: true },
    '/contact': { prerender: true },
    '/company/**': { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } },
    '/company-vs/**': { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } },
    '/api/**': { cors: true }
  },
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  modules: ['@nuxt/ui', '@pinia/nuxt', '@nuxt/fonts', '@nuxtjs/i18n'],
  i18n: {
    lazy: true,
    baseUrl: 'https://citynetpay.com',
    locales: [
      { code: 'en', language: 'en-US', name: 'English', file: 'en.json' },
      { code: 'ja', language: 'ja-JP', name: '日本語', file: 'ja.json' },
      { code: 'de', language: 'de-DE', name: 'Deutsch', file: 'de.json' },
      { code: 'fr', language: 'fr-FR', name: 'Français', file: 'fr.json' },
      { code: 'es', language: 'es-ES', name: 'Español', file: 'es.json' },
      { code: 'ko', language: 'ko-KR', name: '한국어', file: 'ko.json' },
      { code: 'zh', language: 'zh-CN', name: '中文', file: 'zh.json' }
    ],
    defaultLocale: 'en',
    strategy: 'prefix_except_default',
    detectBrowserLanguage: false
  },
  css: ['~/assets/css/main.css'],
  postcss: {
    plugins: {
      tailwindcss: {},
      autoprefixer: {}
    }
  },
  vite: {
    vue: {
      script: {
        propsDestructure: true,
        defineModel: true
      }
    }
  },
  runtimeConfig: {
    jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
    authDbType: process.env.AUTH_DB_TYPE || 'sqlite',
    authDbPath: process.env.AUTH_DB_PATH,
    githubClientId: process.env.GITHUB_CLIENT_ID,
    githubClientSecret: process.env.GITHUB_CLIENT_SECRET,
    googleClientId: process.env.GOOGLE_CLIENT_ID,
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
    resendApiKey: process.env.RESEND_API_KEY,
    turnstileSecretKey: process.env.TURNSTILE_SECRET_KEY,
    stripeSecretKey: process.env.STRIPE_SECRET_KEY,
    stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    public: {
      siteName: 'CityNetPay',
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://citynetpay.com',
      workerApiUrl: process.env.NUXT_PUBLIC_WORKER_API_URL || 'https://api.citynetpay.com',
      accessTokenExpires: process.env.ACCESS_TOKEN_EXPIRES || '900',
      refreshTokenExpires: process.env.REFRESH_TOKEN_EXPIRES || '604800',
      googleAnalyticsId: process.env.NUXT_PUBLIC_GOOGLE_ANALYTICS_ID || process.env.GOOGLE_ANALYTICS_ID || '',
      googleAdsenseId: process.env.NUXT_PUBLIC_GOOGLE_ADSENSE_ID || process.env.GOOGLE_ADSENSE_ID || '',
      adsenseSlotHomeMid: process.env.NUXT_PUBLIC_ADSENSE_SLOT_HOME_MID || '',
      adsenseSlotCompareMid: process.env.NUXT_PUBLIC_ADSENSE_SLOT_COMPARE_MID || '',
      adsenseSlotCompareBottom: process.env.NUXT_PUBLIC_ADSENSE_SLOT_COMPARE_BOTTOM || '',
      adsenseSlotCityMid: process.env.NUXT_PUBLIC_ADSENSE_SLOT_CITY_MID || '',
      affiliateWiseUrl: process.env.NUXT_PUBLIC_AFFILIATE_WISE_URL || 'https://wise.com/',
      affiliateSafetyWingUrl: process.env.NUXT_PUBLIC_AFFILIATE_SAFETYWING_URL || 'https://safetywing.com/nomad-insurance',
      affiliateAiraloUrl: process.env.NUXT_PUBLIC_AFFILIATE_AIRALO_URL || 'https://www.airalo.com/',
      affiliateRemitlyUrl: process.env.NUXT_PUBLIC_AFFILIATE_REMITLY_URL || 'https://www.remitly.com/',
      turnstileSiteKey: process.env.NUXT_PUBLIC_TURNSTILE_SITE_KEY || '',
      enableAuth: process.env.NUXT_PUBLIC_ENABLE_AUTH === 'true',
      enableAds: process.env.NUXT_PUBLIC_ENABLE_ADS === 'true'
    }
  },
  fonts: {
    families: [
      {
        name: 'Space Mono',
        provider: 'none'
      }
    ]
  }
})
