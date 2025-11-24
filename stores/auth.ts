import { defineStore } from 'pinia'

export const useAuthStore = defineStore('auth', {
    state: () => ({
        user: null as null | { id: string, username: string, email: string, role: string },
        loading: false
    }),
    actions: {
        async fetchUser() {
            this.loading = true
            try {
                const { data } = await useFetch('/api/auth/me')
                if (data.value?.user) {
                    this.user = data.value.user as { id: string, username: string, email: string, role: string }
                } else {
                    this.user = null
                }
            } catch (error) {
                this.user = null
            } finally {
                this.loading = false
            }
        },
        async login(credentials: any) {
            const { data, error } = await useFetch('/api/auth/login', {
                method: 'POST',
                body: credentials
            })
            if (error.value) throw error.value
            this.user = data.value?.user ? data.value.user as { id: string, username: string, email: string, role: string } : null
        },
        async register(credentials: any) {
            const { data, error } = await useFetch('/api/auth/register', {
                method: 'POST',
                body: credentials
            })
            if (error.value) throw error.value
            this.user = data.value?.user ? data.value.user as { id: string, username: string, email: string, role: string } : null
        },
        async logout() {
            // Implement logout API if needed, or just clear state and cookie
            // For now, assuming cookie is cleared or we just clear state
            // Ideally we should have a logout endpoint to clear cookie
            const cookie = useCookie('auth_token')
            cookie.value = null
            this.user = null
            navigateTo('/auth/login')
        }
    }
})
