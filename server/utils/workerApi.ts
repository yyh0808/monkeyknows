/**
 * Worker API Client
 * 用于 Nuxt Server API 调用 Worker 获取 MongoDB 数据
 * 
 * 当配置了 NUXT_PUBLIC_WORKER_API_URL 时，Nuxt Server API 会转发请求到 Worker
 * Worker 再通过 Tunnel 调用 webserver 访问 MongoDB
 */

interface WorkerApiConfig {
    baseUrl: string
}

/**
 * 检查是否应该使用 Worker API
 */
export function shouldUseWorkerApi(): boolean {
    const config = useRuntimeConfig()
    const hasWorkerUrl = Boolean(config.public.workerApiUrl)
    console.log('[Worker API] Config check - workerApiUrl:', config.public.workerApiUrl || '(not set)')
    return hasWorkerUrl
}

/**
 * 获取 Worker API 基础 URL
 */
export function getWorkerApiUrl(): string {
    const config = useRuntimeConfig()
    return config.public.workerApiUrl || ''
}

/**
 * 调用 Worker API 获取数据
 */
export async function fetchFromWorker<T>(
    path: string,
    options?: {
        params?: Record<string, string | undefined>
    }
): Promise<T> {
    const baseUrl = getWorkerApiUrl()
    
    if (!baseUrl) {
        throw new Error('Worker API URL not configured')
    }
    
    const url = new URL(path, baseUrl)
    
    // 添加查询参数
    if (options?.params) {
        Object.entries(options.params).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                url.searchParams.set(key, value)
            }
        })
    }
    
    console.log('[Worker API] Fetching:', url.toString())

    const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
        },
    })

    console.log('[Worker API] Response status:', response.status)

    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error' }))
        console.error('[Worker API] Error response:', error)
        throw new Error(error.detail || error.error || `HTTP ${response.status}`)
    }

    const data = await response.json()
    console.log('[Worker API] Success, data keys:', Object.keys(data))
    return data
}

/**
 * POST 请求到 Worker API
 */
export async function postToWorker<T>(
    path: string,
    data: any
): Promise<T> {
    const baseUrl = getWorkerApiUrl()
    
    if (!baseUrl) {
        throw new Error('Worker API URL not configured')
    }
    
    const url = new URL(path, baseUrl)
    
    const response = await fetch(url.toString(), {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
    })
    
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error' }))
        throw new Error(error.detail || error.error || `HTTP ${response.status}`)
    }
    
    return response.json()
}

/**
 * PUT 请求到 Worker API
 */
export async function putToWorker<T>(
    path: string,
    data: any
): Promise<T> {
    const baseUrl = getWorkerApiUrl()
    
    if (!baseUrl) {
        throw new Error('Worker API URL not configured')
    }
    
    const url = new URL(path, baseUrl)
    
    const response = await fetch(url.toString(), {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
    })
    
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error' }))
        throw new Error(error.detail || error.error || `HTTP ${response.status}`)
    }
    
    return response.json()
}
