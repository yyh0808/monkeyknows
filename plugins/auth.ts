export default defineNuxtPlugin(async () => {
  // Phase 1 runs zero-friction without login; skip server-side auth calls during SSG prerender.
  if (import.meta.server) return

  const config = useRuntimeConfig()
  if (!config.public.enableAuth) return

  const auth = useAuthStore()
  await auth.init()
})
