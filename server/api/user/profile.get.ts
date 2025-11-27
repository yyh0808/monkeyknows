import jwt from 'jsonwebtoken'
import { authDb, getD1AuthDb, getAuthDbFromEvent, getContentDbFromEvent } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
    try {
        const config = useRuntimeConfig()

        // Try to get token from header first (Bearer token), then cookies
        // Prioritize access_token, then fall back to legacy auth_token
        let token = getHeader(event, 'Authorization')?.split(' ')[1]

        if (!token) {
            token = getCookie(event, 'access_token') || getCookie(event, 'auth_token')
        }

        if (!token) {
            throw createError({ statusCode: 401, statusMessage: 'Unauthorized: No token provided' })
        }

        let userId
        try {
            const decoded = jwt.verify(token, config.jwtSecret) as any
            userId = decoded.id
        } catch (e) {
            throw createError({ statusCode: 401, statusMessage: 'Unauthorized: Invalid token' })
        }

        // Get Auth DB (D1 or SQLite)
        const db = getAuthDbFromEvent(event)

        // 1. Get User Info
        const user = await db.users.findById(userId)
        if (!user) {
            throw createError({ statusCode: 404, statusMessage: 'User not found' })
        }

        // 2. Get User Entries (from MongoDB/ContentDB)
        let entries: any[] = []
        try {
            const contentDb = getContentDbFromEvent(event)
            entries = await contentDb.entries.find(e => e.authorId === userId)
        } catch (error: any) {
            console.error('[Profile API] Error fetching entries:', error.message)
            // Continue with empty entries array
        }

        // 3. Get User PRs (from AuthDB user_prs table)
        let prs: any[] = []
        try {
            if (db.userPrs && typeof db.userPrs.findByUserId === 'function') {
                prs = await db.userPrs.findByUserId(userId)
            } else {
                console.warn('[Profile API] userPrs not available in database adapter')
            }
        } catch (error: any) {
            console.error('[Profile API] Error fetching PRs:', error.message)
            // Continue with empty prs array
        }

        return {
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                avatar_url: user.avatar_url,
                created_at: user.created_at
            },
            entries: entries.map(e => ({
                id: e._id,
                slug: e.slug,
                title: e.title,
                updatedAt: e.updatedAt,
                views: e.views
            })),
            prs
        }
    } catch (error: any) {
        // If it's already a createError, rethrow it
        if (error.statusCode) {
            throw error
        }

        // Log unexpected errors
        console.error('[Profile API] Unexpected error:', error)

        throw createError({
            statusCode: 500,
            statusMessage: 'Failed to load profile: ' + error.message
        })
    }
})
