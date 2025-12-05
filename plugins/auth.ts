export default defineNuxtPlugin(async (nuxtApp) => {
    const auth = useAuthStore()

    // Initialize auth state (fetch user from cookie/session)
    await auth.init()
})
