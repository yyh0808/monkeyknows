/**
 * Categories API Handler
 */

import { getCategories } from '../utils/kv'
import type { Env } from '../types'

/**
 * GET /api/categories - Get all categories with entry counts
 */
export async function handleGetCategories(request: Request, env: Env): Promise<Response> {
    try {
        const categories = await getCategories(env.CONTENT_KV)
        return Response.json(categories)
    } catch (error: any) {
        console.error('[API] Error getting categories:', error)
        return Response.json({
            error: 'Failed to get categories',
            details: error.message
        }, { status: 500 })
    }
}
