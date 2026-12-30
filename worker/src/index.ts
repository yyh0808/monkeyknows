/**
 * Dev Wiki Worker - Main Entry Point
 * 
 * This Cloudflare Worker handles all database queries and KV operations
 * for the Dev Wiki website. Authentication is handled by the Page Functions.
 */

import {
    handleListEntries,
    handleSearchEntries,
    handleGetEntry,
    handleCreateEntry,
    handleUpdateEntry
} from './handlers/entries'
import {
    handleListEntriesMongo,
    handleSearchEntriesMongo,
    handleGetEntryMongo,
    handleCreateEntryMongo,
    handleUpdateEntryMongo,
    handleGetCategoriesMongo,
    handleGetRandomEntryMongo
} from './handlers/entries-mongo'
import {
    handleListTopicsMongo,
    handleGetTopicMongo,
    handleGetArticleMongo
} from './handlers/tutorials-mongo'
import { handleGetCategories } from './handlers/categories'
import {
    handleSendVerificationCode,
    handleVerifyCode,
    handleContactForm,
    handleResetPassword
} from './handlers/email'
import {
    handlePreflight,
    addCorsHeaders,
    parseAllowedOrigins,
    type CorsConfig
} from './middleware/cors'
import type { Env } from './types'

export default {
    async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
        const url = new URL(request.url)
        const method = request.method
        const pathname = url.pathname

        // Parse CORS config from environment
        const corsConfig: CorsConfig = {
            allowedOrigins: parseAllowedOrigins(env.ALLOWED_ORIGINS),
            allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
            allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
            maxAge: 86400,
        }

        // Handle CORS preflight
        if (method === 'OPTIONS') {
            return handlePreflight(request, corsConfig)
        }

        let response: Response

        try {
            // Route requests
            response = await routeRequest(request, env, pathname, method)
        } catch (error: any) {
            console.error('[Worker] Unhandled error:', error)
            response = Response.json(
                { error: 'Internal server error', details: error.message },
                { status: 500 }
            )
        }

        // Add CORS headers to response
        return addCorsHeaders(response, request, corsConfig)
    },
}

/**
 * Route requests to appropriate handlers
 * 
 * 数据源选择逻辑：
 * - 配置了 WEBSERVER_API_URL: 使用 MongoDB (通过 Tunnel 访问 webserver)
 * - 未配置: 使用 KV 存储
 */
async function routeRequest(
    request: Request,
    env: Env,
    pathname: string,
    method: string
): Promise<Response> {

    // 判断是否使用 MongoDB (通过 webserver)
    const useMongoDB = Boolean(env.WEBSERVER_API_URL && env.WEBSERVER_API_READ_KEY)

    // API Routes

    // GET /api/entries/search - Search entries
    if (pathname === '/api/entries/search' && method === 'GET') {
        return useMongoDB
            ? handleSearchEntriesMongo(request, env)
            : handleSearchEntries(request, env)
    }

    // GET /api/entries - List entries
    if (pathname === '/api/entries' && method === 'GET') {
        return useMongoDB
            ? handleListEntriesMongo(request, env)
            : handleListEntries(request, env)
    }

    // POST /api/entries - Create new entry
    if (pathname === '/api/entries' && method === 'POST') {
        return useMongoDB
            ? handleCreateEntryMongo(request, env)
            : handleCreateEntry(request, env)
    }

    // GET /api/entries/random - Get random entry (must be before :slug route)
    if (pathname === '/api/entries/random' && method === 'GET') {
        if (!useMongoDB) {
            return Response.json({ error: 'Random entry requires MongoDB backend' }, { status: 503 })
        }
        return handleGetRandomEntryMongo(request, env)
    }

    // GET /api/entries/:slug - Get single entry
    const entryMatch = pathname.match(/^\/api\/entries\/([^\/]+)$/)
    if (entryMatch && method === 'GET') {
        return useMongoDB
            ? handleGetEntryMongo(request, env, entryMatch[1])
            : handleGetEntry(request, env, entryMatch[1])
    }

    // PUT /api/entries/:slug - Update entry
    if (entryMatch && method === 'PUT') {
        return useMongoDB
            ? handleUpdateEntryMongo(request, env, entryMatch[1])
            : handleUpdateEntry(request, env, entryMatch[1])
    }

    // GET /api/categories - Get categories
    if (pathname === '/api/categories' && method === 'GET') {
        return useMongoDB
            ? handleGetCategoriesMongo(request, env)
            : handleGetCategories(request, env)
    }

    // =====================================================
    // Tutorial Routes (MongoDB only)
    // =====================================================

    // GET /api/tutorials - List tutorial topics
    if (pathname === '/api/tutorials' && method === 'GET') {
        if (!useMongoDB) {
            return Response.json({ error: 'Tutorials require MongoDB backend' }, { status: 503 })
        }
        return handleListTopicsMongo(request, env)
    }

    // GET /api/tutorials/:topic/:slug - Get tutorial article (must be before topic route)
    const articleMatch = pathname.match(/^\/api\/tutorials\/([^\/]+)\/([^\/]+)$/)
    if (articleMatch && method === 'GET') {
        if (!useMongoDB) {
            return Response.json({ error: 'Tutorials require MongoDB backend' }, { status: 503 })
        }
        return handleGetArticleMongo(request, env, articleMatch[1], articleMatch[2])
    }

    // GET /api/tutorials/:topic - Get tutorial topic detail
    const topicMatch = pathname.match(/^\/api\/tutorials\/([^\/]+)$/)
    if (topicMatch && method === 'GET') {
        if (!useMongoDB) {
            return Response.json({ error: 'Tutorials require MongoDB backend' }, { status: 503 })
        }
        return handleGetTopicMongo(request, env, topicMatch[1])
    }

    // =====================================================
    // Email Routes
    // =====================================================

    // POST /api/email/send-code - Send verification code
    if (pathname === '/api/email/send-code' && method === 'POST') {
        return handleSendVerificationCode(request, env)
    }

    // POST /api/email/verify-code - Verify code
    if (pathname === '/api/email/verify-code' && method === 'POST') {
        return handleVerifyCode(request, env)
    }

    // POST /api/email/contact - Submit contact form
    if (pathname === '/api/email/contact' && method === 'POST') {
        return handleContactForm(request, env)
    }

    // POST /api/auth/reset-password - Reset password with verification code
    if (pathname === '/api/auth/reset-password' && method === 'POST') {
        return handleResetPassword(request, env)
    }

    // Health check
    if (pathname === '/health' || pathname === '/') {
        return Response.json({
            status: 'ok',
            service: 'dev-wiki-worker',
            timestamp: new Date().toISOString(),
        })
    }

    // 404 for unknown routes
    return Response.json({ error: 'Not found' }, { status: 404 })
}
