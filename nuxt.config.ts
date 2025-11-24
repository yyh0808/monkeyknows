// https://nuxt.com/docs/api/configuration/nuxt-config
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
    jwtSecret: process.env.JWT_SECRET,
    authDbType: process.env.AUTH_DB_TYPE || 'sqlite',
    authDbPath: process.env.AUTH_DB_PATH || './auth.db',
    contentDbType: process.env.CONTENT_DB_TYPE || 'json',
    mongodbUri: process.env.MONGODB_URI,
  }
})
