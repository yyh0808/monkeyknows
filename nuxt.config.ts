import { defineNuxtConfig } from 'nuxt/config'
import { writeFileSync } from 'fs'
import { resolve } from 'path'

export default defineNuxtConfig({
  hooks: {
    'build:before': () => {
      // Create tsconfig.app.json for Vite Vue plugin
      const tsconfigAppPath = resolve(process.cwd(), '.nuxt/tsconfig.app.json')
      const tsconfigApp = {
        extends: './tsconfig.json',
        compilerOptions: {
          composite: true,
          types: []
        },
        include: ['../**/*', '../.nuxt/nuxt.d.ts'],
        exclude: ['../node_modules', '../.nuxt', '../dist']
      }

      // Create tsconfig.node.json for Vite
      const tsconfigNodePath = resolve(process.cwd(), '.nuxt/tsconfig.node.json')
      const tsconfigNode = {
        extends: './tsconfig.server.json',
        compilerOptions: {
          composite: true,
          types: ['node']
        },
        include: ['../**/*.config.*', '../.nuxt/**/*'],
        exclude: ['../node_modules', '../dist']
      }

      // Create tsconfig.shared.json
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
        console.log('[Nuxt Hook] Created all required tsconfig files')
      } catch (e) {
        console.warn('[Nuxt Hook] Failed to create tsconfig files:', e)
      }
    }
  },
  // SSR enabled for Cloudflare Pages Functions
  ssr: true,
  nitro: {
    preset: 'cloudflare-pages',
    // Enable Node.js compatibility for Cloudflare Workers
    compatibilityDate: '2024-09-23',
    compatibilityFlags: ['nodejs_compat'],
    // Output directory for Cloudflare Pages
    output: {
      dir: 'dist',
      publicDir: 'dist'
    },
    // Externalize problematic Node.js modules
    externals: {
      external: ['better-sqlite3']
    }
  },
  // Route rules for hybrid rendering
  routeRules: {
    // Static pages - prerender at build time
    '/': { prerender: true },
    '/privacy': { prerender: true },
    '/terms': { prerender: true },
    '/search': { prerender: true },
    '/categories': { prerender: true },
    '/tags': { prerender: true },
    // Auth pages - SSR (need fresh state)
    '/auth/**': { ssr: true },
    '/user/**': { ssr: true },
    '/editor/**': { ssr: true },
    // Wiki pages - SSR with ISR-like caching (optional: can add swr for caching)
    '/wiki/**': { ssr: true },
    '/categories/**': { ssr: true },
    // API routes - server-side only
    '/api/**': { cors: true }
  },
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxt/ui', '@pinia/nuxt', '@nuxt/fonts', '@nuxtjs/i18n'],
  i18n: {
    lazy: true,
    locales: [
      { code: 'en', name: 'English', file: 'en.json' },
      { code: 'fr', name: 'Français', file: 'fr.json' },
      { code: 'zh', name: '中文', file: 'zh.json' },
      { code: 'ja', name: '日本語', file: 'ja.json' },
      { code: 'ko', name: '한국어', file: 'ko.json' },
      { code: 'es', name: 'Español', file: 'es.json' },
      { code: 'it', name: 'Italiano', file: 'it.json' },
      { code: 'ru', name: 'Русский', file: 'ru.json' }
    ],
    defaultLocale: 'en',
    strategy: 'prefix_except_default',
    detectBrowserLanguage: false
  },
  css: ['~/assets/css/main.css'],
  postcss: {
    plugins: {
      tailwindcss: {},
      autoprefixer: {},
    },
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
    // Server-only secrets
    jwtSecret: process.env.JWT_SECRET || 'secret', // Added default 'secret'
    authDbType: process.env.AUTH_DB_TYPE || 'sqlite',
    authDbPath: process.env.AUTH_DB_PATH, // Removed default './auth.db'
    contentDbType: process.env.CONTENT_DB_TYPE || 'json',
    mongodbUri: process.env.MONGODB_URI,
    githubRepoOwner: process.env.GITHUB_REPO_OWNER || 'owner',
    githubRepoName: process.env.GITHUB_REPO_NAME || 'repo',
    githubPat: process.env.GITHUB_PAT || '',
    githubWebhookSecret: process.env.GITHUB_WEBHOOK_SECRET || '',
    // OAuth credentials
    githubClientId: process.env.GITHUB_CLIENT_ID,
    githubClientSecret: process.env.GITHUB_CLIENT_SECRET,
    googleClientId: process.env.GOOGLE_CLIENT_ID,
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
    // Email service
    resendApiKey: process.env.RESEND_API_KEY,
    // Turnstile secret key (server-side only)
    turnstileSecretKey: process.env.TURNSTILE_SECRET_KEY,
    // Public config (exposed to client)
    public: {
      accessTokenExpires: process.env.ACCESS_TOKEN_EXPIRES || '900',
      refreshTokenExpires: process.env.REFRESH_TOKEN_EXPIRES || '604800',
      googleAnalyticsId: process.env.GOOGLE_ANALYTICS_ID || '',
      googleAdsenseId: process.env.GOOGLE_ADSENSE_ID || '',
      // Turnstile site key (public, can be exposed)
      turnstileSiteKey: process.env.NUXT_PUBLIC_TURNSTILE_SITE_KEY,
    }
  },
  fonts: {
    families: [
      {
        name: 'Space Mono',
        provider: 'none' // Using local files in /public/fonts/
      }
    ]
  }
})
