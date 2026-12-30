/**
 * Tutorials API Handlers - MongoDB via Webserver
 * 通过 CF Tunnel 请求内网 webserver 的 MongoDB API
 * 
 * 对齐前端 server/api/tutorials/ 的接口格式
 */

import { createWebserverClient, type WebserverClient } from '../utils/webserver'
import type { Env } from '../types'

// Topic 类型定义
interface Topic {
    _id?: string
    slug: string
    title: string
    description: string
    icon?: string
    tags?: string[]
    locale?: string
    order?: number
    createdAt?: string
    updatedAt?: string
}

interface TopicWithCount extends Topic {
    articleCount: number
}

// Article 类型定义
interface Article {
    _id?: string
    slug: string
    topicSlug: string
    title: string
    content: string
    locale?: string
    order?: number
    createdAt?: string
    updatedAt?: string
}

interface ArticleSummary {
    slug: string
    title: string
    order: number
    topicSlug: string
    locale?: string
    createdAt?: string
    updatedAt?: string
}

interface ArticleNavItem {
    slug: string
    title: string
    order: number
}

interface SidebarItem {
    slug: string
    title: string
    order: number
    isCurrent: boolean
}

// API 响应类型
interface TopicListResponse {
    topics: TopicWithCount[]
    tags: string[]
    total: number
}

interface TopicDetailResponse {
    topic: Topic
    articles: ArticleSummary[]
    totalArticles: number
}

interface ArticleDetailResponse {
    topic: {
        slug: string
        title: string
        description: string
        icon?: string
    }
    article: Article
    navigation: {
        prev: ArticleNavItem | null
        next: ArticleNavItem | null
    }
    sidebar: SidebarItem[]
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
    console.log('[Worker] Creating webserver client for tutorials, VPC_SERVICE:', env.VPC_SERVICE ? 'available' : 'not available')
    return createWebserverClient({
        baseUrl: env.WEBSERVER_API_URL,
        readKey: env.WEBSERVER_API_READ_KEY,
        writeKey: env.WEBSERVER_API_WRITE_KEY || env.WEBSERVER_API_READ_KEY,
        vpcService: env.VPC_SERVICE,  // 传递 VPC Service Binding
    })
}

/**
 * GET /api/tutorials - 获取教程主题列表
 */
export async function handleListTopicsMongo(request: Request, env: Env): Promise<Response> {
    const client = getClient(env)
    if (!client) {
        return Response.json({ error: 'Webserver not configured' }, { status: 503 })
    }

    const url = new URL(request.url)
    const locale = url.searchParams.get('locale') || 'en'
    const tag = url.searchParams.get('tag') || undefined

    try {
        const result = await client.get<TopicListResponse>('/api/tutorials', {
            locale,
            tag,
        })
        return Response.json(result)
    } catch (error: any) {
        console.error('[Worker] Error fetching tutorials from webserver:', error)
        return Response.json({ error: error.message }, { status: 500 })
    }
}

/**
 * GET /api/tutorials/:topic - 获取主题详情和文章列表
 */
export async function handleGetTopicMongo(request: Request, env: Env, topicSlug: string): Promise<Response> {
    const client = getClient(env)
    if (!client) {
        return Response.json({ error: 'Webserver not configured' }, { status: 503 })
    }

    const url = new URL(request.url)
    const locale = url.searchParams.get('locale') || 'en'

    try {
        const result = await client.get<TopicDetailResponse>(
            `/api/tutorials/${encodeURIComponent(topicSlug)}`,
            { locale }
        )
        return Response.json(result)
    } catch (error: any) {
        if (error.message.includes('404') || error.message.includes('not found')) {
            return Response.json({ error: 'Topic not found' }, { status: 404 })
        }
        console.error('[Worker] Error fetching topic from webserver:', error)
        return Response.json({ error: error.message }, { status: 500 })
    }
}

/**
 * GET /api/tutorials/:topic/:slug - 获取文章详情（含导航）
 */
export async function handleGetArticleMongo(
    request: Request,
    env: Env,
    topicSlug: string,
    articleSlug: string
): Promise<Response> {
    const client = getClient(env)
    if (!client) {
        return Response.json({ error: 'Webserver not configured' }, { status: 503 })
    }

    const url = new URL(request.url)
    const locale = url.searchParams.get('locale') || 'en'

    try {
        const result = await client.get<ArticleDetailResponse>(
            `/api/tutorials/${encodeURIComponent(topicSlug)}/${encodeURIComponent(articleSlug)}`,
            { locale }
        )
        return Response.json(result)
    } catch (error: any) {
        if (error.message.includes('404') || error.message.includes('not found')) {
            return Response.json({ error: 'Article not found' }, { status: 404 })
        }
        console.error('[Worker] Error fetching article from webserver:', error)
        return Response.json({ error: error.message }, { status: 500 })
    }
}
