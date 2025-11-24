import { defineStore } from 'pinia'

export interface User {
  id: string
  username: string
  email: string
  role: string
  avatar_url?: string | null
  email_verified?: boolean
}

export interface LoginCredentials {
  email: string
  password: string
  captchaToken: string
}

export interface RegisterCredentials {
  username: string
  email: string
  password: string
  captchaToken: string
  emailCode?: string
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    loading: false,
    expiresAt: null as number | null
  }),

  getters: {
    isLoggedIn: (state) => !!state.user,
    isAdmin: (state) => state.user?.role === 'admin',
    isEmailVerified: (state) => state.user?.email_verified ?? false
  },

  actions: {
    async fetchUser() {
      this.loading = true
      try {
        const data = await $fetch<{ user: User }>('/api/auth/me')
        if (data?.user) {
          this.user = data.user
        } else {
          this.user = null
        }
      } catch {
        this.user = null
      } finally {
        this.loading = false
      }
    },

    async login(credentials: LoginCredentials) {
      const data = await $fetch<{ user: User; expiresIn?: number }>('/api/auth/login', {
        method: 'POST',
        body: credentials
      })

      if (data?.user) {
        this.user = data.user
        if (data.expiresIn) {
          this.expiresAt = Date.now() + data.expiresIn * 1000
          this.scheduleTokenRefresh(data.expiresIn)
        }
      }

      return data
    },

    async register(credentials: RegisterCredentials) {
      const data = await $fetch<{ user: User; expiresIn?: number }>('/api/auth/register', {
        method: 'POST',
        body: credentials
      })

      if (data?.user) {
        this.user = data.user
        if (data.expiresIn) {
          this.expiresAt = Date.now() + data.expiresIn * 1000
          this.scheduleTokenRefresh(data.expiresIn)
        }
      }

      return data
    },

    async logout() {
      try {
        await $fetch('/api/auth/logout', { method: 'POST' })
      } catch {
        // Ignore errors
      }

      // Clear legacy cookie
      const cookie = useCookie('auth_token')
      cookie.value = null

      this.user = null
      this.expiresAt = null

      navigateTo('/auth/login')
    },

    async refreshToken() {
      try {
        const data = await $fetch<{ success: boolean; expiresIn: number }>('/api/auth/refresh', {
          method: 'POST'
        })

        if (data?.success && data.expiresIn) {
          this.expiresAt = Date.now() + data.expiresIn * 1000
          this.scheduleTokenRefresh(data.expiresIn)
        }

        return true
      } catch {
        // Token refresh failed, user needs to login again
        this.user = null
        this.expiresAt = null
        return false
      }
    },

    scheduleTokenRefresh(expiresIn: number) {
      // Refresh token 1 minute before expiry
      const refreshTime = (expiresIn - 60) * 1000
      if (refreshTime > 0) {
        setTimeout(() => {
          if (this.user) {
            this.refreshToken()
          }
        }, refreshTime)
      }
    },

    // Initialize auth state (call this in app.vue or plugin)
    async init() {
      await this.fetchUser()
      if (this.user) {
        // Schedule token refresh if we have a user
        this.scheduleTokenRefresh(900) // Assume 15 min default
      }
    }
  }
})
