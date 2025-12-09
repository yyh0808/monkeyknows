/**
 * Worker API Composable
 * 
 * Provides typed API calls to the Worker for entries and categories.
 * Handles CORS, auth token forwarding, and error handling.
 */

interface WorkerApiOptions {
    baseUrl?: string
}

interface Entry {
    _id?: string
    slug: string
    title: string
    content?: string
    sections?: Section[]
    tags?: string[]
    category?: string
    locale?: string
    language?: string
    author?: string
    authorId?: string
    views?: number
    latestVersion?: number
    type?: string
    license?: string
    version?: string
    documentationUrl?: string
    officialWebsiteUrl?: string
    createdAt?: string
    updatedAt?: string
}

interface Section {
    id: string
    type: string
    title: string
    content: string
    order: number
    required?: boolean
}

interface SearchResult {
    slug: string
    title: string
    excerpt: string
    author: string
    date: string
    updatedAt: string
    tags: string[]
    category: string
}

interface Category {
    slug: string
    name: string
    count: number
}

interface CreateEntryRequest {
    title: string
    slug?: string
    language: string
    category: string
    tags?: string[]
    sections: Section[]
    type?: string
    license?: string
    version?: string
    documentationUrl?: string
    officialWebsiteUrl?: string
    authorId?: string
}

interface UpdateEntryRequest {
    title?: string
    sections?: Section[]
    tags?: string[]
    changeLog: string
    editorId?: string
    [key: string]: any
}

interface ApiResponse<T> {
    data: T | null
    error: string | null
}

// Email API types
interface SendCodeRequest {
    email: string
    turnstileToken: string
    purpose: 'register' | 'reset_password'
}

interface VerifyCodeRequest {
    email: string
    code: string
    purpose: 'register' | 'reset_password'
}

interface ContactFormRequest {
    name: string
    email: string
    subject: string
    message: string
    turnstileToken: string
}

interface ResetPasswordRequest {
    email: string
    code: string
    newPassword: string
}

interface EmailApiResponse {
    success: boolean
    message: string
}

interface FetchOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
    body?: string
    headers?: Record<string, string>
}

export function useWorkerApi(options?: WorkerApiOptions) {
    const config = useRuntimeConfig()
    const baseUrl = options?.baseUrl || config.public.workerApiUrl || ''

    /**
     * Make a request to the Worker API
     */
    async function request<T>(
        endpoint: string,
        fetchOptions: FetchOptions = {}
    ): Promise<ApiResponse<T>> {
        // If no baseUrl, fall back to local API (for dev or when worker is not configured)
        const url = baseUrl ? `${baseUrl}${endpoint}` : endpoint

        try {
            const response = await $fetch<T>(url, {
                method: fetchOptions.method || 'GET',
                body: fetchOptions.body,
                credentials: 'include', // Include cookies for CORS
                headers: {
                    'Content-Type': 'application/json',
                    ...fetchOptions.headers,
                },
            })

            return { data: response, error: null }
        } catch (error: any) {
            console.error(`[WorkerAPI] Error calling ${endpoint}:`, error)
            return {
                data: null,
                error: error.data?.error || error.message || 'Unknown error'
            }
        }
    }

    /**
     * Get auth token from cookies or store
     */
    function getAuthToken(): string | undefined {
        if (import.meta.server) return undefined

        // Try to get token from cookies
        const cookies = document.cookie.split(';')
        for (const cookie of cookies) {
            const [name, value] = cookie.trim().split('=')
            if (name === 'access_token' || name === 'auth_token') {
                return value
            }
        }
        return undefined
    }

    /**
     * GET /api/entries - List entries
     */
    async function getEntries(params?: {
        locale?: string
        category?: string
        tag?: string
    }): Promise<ApiResponse<Entry[]>> {
        const searchParams = new URLSearchParams()
        if (params?.locale) searchParams.set('locale', params.locale)
        if (params?.category) searchParams.set('category', params.category)
        if (params?.tag) searchParams.set('tag', params.tag)

        const query = searchParams.toString()
        const endpoint = `/api/entries${query ? `?${query}` : ''}`

        return request<Entry[]>(endpoint)
    }

    /**
     * GET /api/entries/search - Search entries
     */
    async function searchEntries(params: {
        q?: string
        locale?: string
        category?: string
        tag?: string
    }): Promise<ApiResponse<SearchResult[]>> {
        const searchParams = new URLSearchParams()
        if (params.q) searchParams.set('q', params.q)
        if (params.locale) searchParams.set('locale', params.locale)
        if (params.category) searchParams.set('category', params.category)
        if (params.tag) searchParams.set('tag', params.tag)

        const query = searchParams.toString()
        const endpoint = `/api/entries/search${query ? `?${query}` : ''}`

        return request<SearchResult[]>(endpoint)
    }

    /**
     * GET /api/entries/:slug - Get single entry
     */
    async function getEntry(slug: string): Promise<ApiResponse<Entry>> {
        return request<Entry>(`/api/entries/${encodeURIComponent(slug)}`)
    }

    /**
     * POST /api/entries - Create new entry
     */
    async function createEntry(data: CreateEntryRequest): Promise<ApiResponse<{ success: boolean; entry: Entry; message: string }>> {
        const token = getAuthToken()

        return request<{ success: boolean; entry: Entry; message: string }>('/api/entries', {
            method: 'POST',
            body: JSON.stringify(data),
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        })
    }

    /**
     * PUT /api/entries/:slug - Update entry
     */
    async function updateEntry(
        slug: string,
        data: UpdateEntryRequest
    ): Promise<ApiResponse<{ success: boolean; entry: Entry; message: string }>> {
        const token = getAuthToken()

        return request<{ success: boolean; entry: Entry; message: string }>(
            `/api/entries/${encodeURIComponent(slug)}`,
            {
                method: 'PUT',
                body: JSON.stringify(data),
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            }
        )
    }

    /**
     * GET /api/categories - Get categories
     */
    async function getCategories(): Promise<ApiResponse<Category[]>> {
        return request<Category[]>('/api/categories')
    }

    // =====================================================
    // Email API Methods
    // =====================================================

    /**
     * POST /api/email/send-code - Send verification code
     */
    async function sendVerificationCode(
        data: SendCodeRequest
    ): Promise<ApiResponse<EmailApiResponse>> {
        return request<EmailApiResponse>('/api/email/send-code', {
            method: 'POST',
            body: JSON.stringify(data),
        })
    }

    /**
     * POST /api/email/verify-code - Verify code
     */
    async function verifyCode(
        data: VerifyCodeRequest
    ): Promise<ApiResponse<EmailApiResponse>> {
        return request<EmailApiResponse>('/api/email/verify-code', {
            method: 'POST',
            body: JSON.stringify(data),
        })
    }

    /**
     * POST /api/email/contact - Submit contact form
     */
    async function submitContactForm(
        data: ContactFormRequest
    ): Promise<ApiResponse<EmailApiResponse>> {
        return request<EmailApiResponse>('/api/email/contact', {
            method: 'POST',
            body: JSON.stringify(data),
        })
    }

    /**
     * POST /api/auth/reset-password - Reset password
     */
    async function resetPassword(
        data: ResetPasswordRequest
    ): Promise<ApiResponse<EmailApiResponse>> {
        return request<EmailApiResponse>('/api/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify(data),
        })
    }

    return {
        // Entry methods
        getEntries,
        searchEntries,
        getEntry,
        createEntry,
        updateEntry,
        getCategories,
        // Email methods
        sendVerificationCode,
        verifyCode,
        submitContactForm,
        resetPassword,
        // Expose baseUrl for debugging
        baseUrl,
    }
}
