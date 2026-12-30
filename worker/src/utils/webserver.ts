/**
 * Webserver API Client
 * 通过 CF Tunnel (VPC Service Binding) 请求内网 webserver 的 MongoDB API
 */

import type { Fetcher } from '../types'

interface WebserverConfig {
    baseUrl: string
    readKey: string
    writeKey: string
    vpcService?: Fetcher  // VPC Service Binding for accessing Tunnel
}

/**
 * 创建 Webserver API 客户端
 */
export function createWebserverClient(config: WebserverConfig) {
    const { baseUrl, readKey, writeKey, vpcService } = config

    // 使用 VPC Service Binding 或回退到全局 fetch
    const doFetch = vpcService
        ? (input: RequestInfo | URL, init?: RequestInit) => vpcService.fetch(input, init)
        : fetch

    /**
     * 发送只读请求
     */
    async function get<T>(path: string, params?: Record<string, string>): Promise<T> {
        const url = new URL(path, baseUrl)
        if (params) {
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    url.searchParams.set(key, value)
                }
            })
        }

        console.log('[Webserver Client] GET', url.toString(), vpcService ? '(via VPC)' : '(direct)')

        const response = await doFetch(url.toString(), {
            method: 'GET',
            headers: {
                'X-API-Key': readKey,
                'Content-Type': 'application/json',
            },
        })

        console.log('[Webserver Client] Response status:', response.status)

        if (!response.ok) {
            const errorText = await response.text()
            console.error('[Webserver Client] Error response:', errorText)
            let error: any
            try {
                error = JSON.parse(errorText)
            } catch {
                error = { error: errorText || 'Unknown error' }
            }
            throw new Error(error.detail || error.error || `HTTP ${response.status}`)
        }

        return response.json()
    }

    /**
     * 发送写入请求 (POST)
     */
    async function post<T>(path: string, data: any): Promise<T> {
        const url = new URL(path, baseUrl)

        console.log('[Webserver Client] POST', url.toString(), vpcService ? '(via VPC)' : '(direct)')

        const response = await doFetch(url.toString(), {
            method: 'POST',
            headers: {
                'X-API-Key': writeKey,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        })

        if (!response.ok) {
            const errorText = await response.text()
            let error: any
            try {
                error = JSON.parse(errorText)
            } catch {
                error = { error: errorText || 'Unknown error' }
            }
            throw new Error(error.detail || error.error || `HTTP ${response.status}`)
        }

        return response.json()
    }

    /**
     * 发送更新请求 (PUT)
     */
    async function put<T>(path: string, data: any): Promise<T> {
        const url = new URL(path, baseUrl)

        console.log('[Webserver Client] PUT', url.toString(), vpcService ? '(via VPC)' : '(direct)')

        const response = await doFetch(url.toString(), {
            method: 'PUT',
            headers: {
                'X-API-Key': writeKey,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        })

        if (!response.ok) {
            const errorText = await response.text()
            let error: any
            try {
                error = JSON.parse(errorText)
            } catch {
                error = { error: errorText || 'Unknown error' }
            }
            throw new Error(error.detail || error.error || `HTTP ${response.status}`)
        }

        return response.json()
    }

    /**
     * 发送删除请求 (DELETE)
     * 需要 admin 角色
     */
    async function del<T>(path: string, isAdmin: boolean = false): Promise<T> {
        const url = new URL(path, baseUrl)

        const headers: Record<string, string> = {
            'X-API-Key': writeKey,
            'Content-Type': 'application/json',
        }

        if (isAdmin) {
            headers['X-Admin-Role'] = 'admin'
        }

        console.log('[Webserver Client] DELETE', url.toString(), vpcService ? '(via VPC)' : '(direct)')

        const response = await doFetch(url.toString(), {
            method: 'DELETE',
            headers,
        })

        if (!response.ok) {
            const errorText = await response.text()
            let error: any
            try {
                error = JSON.parse(errorText)
            } catch {
                error = { error: errorText || 'Unknown error' }
            }
            throw new Error(error.detail || error.error || `HTTP ${response.status}`)
        }

        return response.json()
    }

    return { get, post, put, del }
}

export type WebserverClient = ReturnType<typeof createWebserverClient>
