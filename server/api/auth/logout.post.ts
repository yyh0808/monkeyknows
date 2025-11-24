/**
 * Logout API Endpoint
 * POST /api/auth/logout
 *
 * Supports both local SQLite (dev) and Cloudflare D1 (production)
 */
import { createHash } from 'crypto'
import { getD1AuthDb, getSafeAuthDb } from '~/server/utils/dbAdapter'

function sha256(str: string): string {
    return createHash('sha256').update(str).digest('hex')
}

export default defineEventHandler(async (event) => {
    const refreshToken = getCookie(event, 'refresh_token')

    if (refreshToken) {
        const tokenHash = sha256(refreshToken)
        const d1Db = getD1AuthDb(event)

        if (d1Db) {
            // D1 path
            try {
                await d1Db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?')
                    .bind(tokenHash).run()
            } catch {
                // Ignore errors
            }
        } else {
            // SQLite path
            const db = getSafeAuthDb()
            if (db) {
                try {
                    await db.refreshTokens.revoke(tokenHash)
                } catch {
                    // Ignore errors
                }
            }
        }
    }

    // Clear all auth cookies
    deleteCookie(event, 'access_token', { path: '/' })
    deleteCookie(event, 'refresh_token', { path: '/api/auth' })
    deleteCookie(event, 'auth_token', { path: '/' }) // Legacy cookie

    return { success: true }
})
