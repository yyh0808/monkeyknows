/**
 * CORS Middleware for Cloudflare Worker
 * Handles preflight requests and adds CORS headers to responses
 */

export interface CorsConfig {
    allowedOrigins: string[]
    allowedMethods?: string[]
    allowedHeaders?: string[]
    maxAge?: number
}

const defaultConfig: CorsConfig = {
    allowedOrigins: ['http://localhost:3000'],
    allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    maxAge: 86400, // 24 hours
}

/**
 * Check if origin is allowed
 */
export function isOriginAllowed(origin: string | null, allowedOrigins: string[]): boolean {
    if (!origin) return false
    return allowedOrigins.some(allowed => {
        if (allowed === '*') return true
        return origin === allowed || origin.endsWith(allowed.replace('*', ''))
    })
}

/**
 * Create CORS headers for a response
 */
export function createCorsHeaders(origin: string | null, config: CorsConfig = defaultConfig): Headers {
    const headers = new Headers()

    if (origin && isOriginAllowed(origin, config.allowedOrigins)) {
        headers.set('Access-Control-Allow-Origin', origin)
        headers.set('Access-Control-Allow-Credentials', 'true')
    }

    headers.set('Access-Control-Allow-Methods', (config.allowedMethods || defaultConfig.allowedMethods!).join(', '))
    headers.set('Access-Control-Allow-Headers', (config.allowedHeaders || defaultConfig.allowedHeaders!).join(', '))
    headers.set('Access-Control-Max-Age', String(config.maxAge || defaultConfig.maxAge))

    return headers
}

/**
 * Handle CORS preflight (OPTIONS) request
 */
export function handlePreflight(request: Request, config: CorsConfig = defaultConfig): Response {
    const origin = request.headers.get('Origin')
    const headers = createCorsHeaders(origin, config)

    return new Response(null, {
        status: 204,
        headers,
    })
}

/**
 * Add CORS headers to an existing response
 */
export function addCorsHeaders(response: Response, request: Request, config: CorsConfig = defaultConfig): Response {
    const origin = request.headers.get('Origin')
    const corsHeaders = createCorsHeaders(origin, config)

    // Clone and add headers
    const newHeaders = new Headers(response.headers)
    corsHeaders.forEach((value, key) => {
        newHeaders.set(key, value)
    })

    return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: newHeaders,
    })
}

/**
 * Parse allowed origins from environment variable
 */
export function parseAllowedOrigins(envValue: string | undefined): string[] {
    if (!envValue) return defaultConfig.allowedOrigins
    return envValue.split(',').map(origin => origin.trim()).filter(Boolean)
}
