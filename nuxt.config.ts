import { defineNuxtConfig } from 'nuxt/config'
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxt/ui', '@pinia/nuxt', '@nuxt/fonts'],
  css: ['~/assets/css/main.css'],
  postcss: {
    plugins: {
      tailwindcss: {},
      autoprefixer: {},
    },
  },
  runtimeConfig: {
    // Server-only secrets
    jwtSecret: process.env.JWT_SECRET || 'secret', // Added default 'secret'
    authDbType: process.env.AUTH_DB_TYPE || 'sqlite',
    authDbPath: process.env.AUTH_DB_PATH, // Removed default './auth.db'
    contentDbType: process.env.CONTENT_DB_TYPE || 'json',
    mongodbUri: process.env.MONGODB_URI,
    githubOwner: process.env.GITHUB_OWNER || 'owner', // Added
    githubRepo: process.env.GITHUB_REPO || 'repo', // Added
    githubToken: process.env.GITHUB_TOKEN || '', // Added
    // OAuth credentials
    githubClientId: process.env.GITHUB_CLIENT_ID,
    githubClientSecret: process.env.GITHUB_CLIENT_SECRET,
    googleClientId: process.env.GOOGLE_CLIENT_ID,
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
    // Email service
    resendApiKey: process.env.RESEND_API_KEY,
    // Public config (exposed to client)
    public: {
      accessTokenExpires: process.env.ACCESS_TOKEN_EXPIRES || '900',
      refreshTokenExpires: process.env.REFRESH_TOKEN_EXPIRES || '604800',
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
