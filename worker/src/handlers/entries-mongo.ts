/**
 * Entries API Handlers - MongoDB via Webserver
 * 通过 CF Tunnel 请求内网 webserver 的 MongoDB API
 * 
 * 当配置了 WEBSERVER_API_URL 时使用此 handler
 * 否则回退到 KV 存储
 */

import { createWebserverClient, type WebserverClient } from '../utils/webserver'
import type { Env } from '../types'

// Entry 类型定义（与 webserver 一致）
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
    createdAt?: string
    updatedAt?: string
    [key: string]: any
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
    author?: string
    date?: string
    updatedAt?: string
    tags?: string[]
    category?: string
}

interface CategoryCount {
    slug: string
    name: string
    count: number
}

/**
 * 获取 Webserver 客户端
 * 使用 VPC Service Binding 访问 Cloudflare Tunnel 内的服务
 */
function getClient(env: Env): WebserverClient | null {
    if (!env.WEBSERVER_API_URL || !env.WEBSERVER_API_READ_KEY) {
        console.log('[Worker] Webserver not configured - missing URL or READ_KEY')
        return null
    }
    console.log('[Worker] Creating webserver client, VPC_SERVICE:', env.VPC_SERVICE ? 'available' : 'not available')
    return createWebserverClient({
        baseUrl: env.WEBSERVER_API_URL,
        readKey: env.WEBSERVER_API_READ_KEY,
        writeKey: env.WEBSERVER_API_WRITE_KEY || env.WEBSERVER_API_READ_KEY,
        vpcService: env.VPC_SERVICE,  // 传递 VPC Service Binding
    })
}

/**
 * GET /api/entries - 获取文章列表
 */
export async function handleListEntriesMongo(request: Request, env: Env): Promise<Response> {
    const client = getClient(env)
    if (!client) {
        return Response.json({ error: 'Webserver not configured' }, { status: 503 })
    }

    const url = new URL(request.url)
    const locale = url.searchParams.get('locale') || url.searchParams.get('language') || 'en'
    const category = url.searchParams.get('category') || undefined
    const tag = url.searchParams.get('tag') || undefined

    try {
        const entries = await client.get<Entry[]>('/api/entries', {
            locale,
            category,
            tag,
        })
        return Response.json(entries)
    } catch (error: any) {
        console.error('[Worker] Error fetching entries from webserver:', error)
        return Response.json({ error: error.message }, { status: 500 })
    }
}

/**
 * GET /api/entries/search - 搜索文章
 */
export async function handleSearchEntriesMongo(request: Request, env: Env): Promise<Response> {
    const client = getClient(env)
    if (!client) {
        return Response.json({ error: 'Webserver not configured' }, { status: 503 })
    }

    const url = new URL(request.url)
    const q = url.searchParams.get('q') || ''
    const locale = url.searchParams.get('locale') || 'en'
    const category = url.searchParams.get('category') || undefined
    const tag = url.searchParams.get('tag') || undefined

    try {
        const results = await client.get<SearchResult[]>('/api/entries/search', {
            q,
            locale,
            category,
            tag,
        })
        return Response.json(results)
    } catch (error: any) {
        console.error('[Worker] Error searching entries from webserver:', error)
        return Response.json({ error: error.message }, { status: 500 })
    }
}

/**
 * GET /api/entries/:slug - 获取单篇文章
 */
export async function handleGetEntryMongo(request: Request, env: Env, slug: string): Promise<Response> {
    const client = getClient(env)
    if (!client) {
        return Response.json({ error: 'Webserver not configured' }, { status: 503 })
    }

    try {
        const entry = await client.get<Entry>(`/api/entries/${encodeURIComponent(slug)}`)
        return Response.json(entry)
    } catch (error: any) {
        if (error.message.includes('404') || error.message.includes('not found')) {
            return Response.json({ error: 'Entry not found' }, { status: 404 })
        }
        console.error('[Worker] Error fetching entry from webserver:', error)
        return Response.json({ error: error.message }, { status: 500 })
    }
}

/**
 * POST /api/entries - 创建新文章
 */
export async function handleCreateEntryMongo(request: Request, env: Env): Promise<Response> {
    const client = getClient(env)
    if (!client) {
        return Response.json({ error: 'Webserver not configured' }, { status: 503 })
    }

    let body: any
    try {
        body = await request.json()
    } catch {
        return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    // 验证必填字段
    if (!body.title) {
        return Response.json({ error: 'Title is required' }, { status: 400 })
    }
    if (!body.sections || !Array.isArray(body.sections) || body.sections.length === 0) {
        return Response.json({ error: 'At least one section is required' }, { status: 400 })
    }

    try {
        const result = await client.post<{ success: boolean; entry: Entry; message: string }>(
            '/api/entries',
            body
        )
        return Response.json(result, { status: 201 })
    } catch (error: any) {
        if (error.message.includes('409') || error.message.includes('already exists')) {
            return Response.json({ error: 'Entry with this slug already exists' }, { status: 409 })
        }
        console.error('[Worker] Error creating entry via webserver:', error)
        return Response.json({ error: error.message }, { status: 500 })
    }
}

/**
 * PUT /api/entries/:slug - 更新文章
 */
export async function handleUpdateEntryMongo(request: Request, env: Env, slug: string): Promise<Response> {
    const client = getClient(env)
    if (!client) {
        return Response.json({ error: 'Webserver not configured' }, { status: 503 })
    }

    let body: any
    try {
        body = await request.json()
    } catch {
        return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    // 验证 changeLog
    if (!body.changeLog) {
        return Response.json({ error: 'changeLog is required for updates' }, { status: 400 })
    }

    try {
        const result = await client.put<{ success: boolean; entry: Entry; message: string }>(
            `/api/entries/${encodeURIComponent(slug)}`,
            body
        )
        return Response.json(result)
    } catch (error: any) {
        if (error.message.includes('404') || error.message.includes('not found')) {
            return Response.json({ error: 'Entry not found' }, { status: 404 })
        }
        console.error('[Worker] Error updating entry via webserver:', error)
        return Response.json({ error: error.message }, { status: 500 })
    }
}

/**
 * GET /api/categories - 获取分类列表
 */
export async function handleGetCategoriesMongo(request: Request, env: Env): Promise<Response> {
    const client = getClient(env)
    if (!client) {
        return Response.json({ error: 'Webserver not configured' }, { status: 503 })
    }

    try {
        const categories = await client.get<CategoryCount[]>('/api/categories')
        return Response.json(categories)
    } catch (error: any) {
        console.error('[Worker] Error fetching categories from webserver:', error)
        return Response.json({ error: error.message }, { status: 500 })
    }
}

/**
 * GET /api/entries/random - 获取随机文章
 */
export async function handleGetRandomEntryMongo(request: Request, env: Env): Promise<Response> {
    const client = getClient(env)
    if (!client) {
        return Response.json({ error: 'Webserver not configured' }, { status: 503 })
    }

    const url = new URL(request.url)
    const locale = url.searchParams.get('locale') || 'en'

    try {
        // 获取所有文章
        const entries = await client.get<Entry[]>('/api/entries', { locale })

        if (!entries || entries.length === 0) {
            return Response.json({ error: 'No entries found' }, { status: 404 })
        }

        // 随机选择一个
        const randomIndex = Math.floor(Math.random() * entries.length)
        const randomEntry = entries[randomIndex]

        return Response.json({
            slug: randomEntry.slug,
            title: randomEntry.title,
            url: `/wiki/${randomEntry.slug}`
        })
    } catch (error: any) {
        console.error('[Worker] Error fetching random entry from webserver:', error)
        return Response.json({ error: error.message }, { status: 500 })
    }
}
