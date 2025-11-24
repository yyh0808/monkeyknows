/**
 * Token Refresh API Endpoint
 * POST /api/auth/refresh
 *
 * Supports both local SQLite (dev) and Cloudflare D1 (production)
 */
import jwt from 'jsonwebtoken'
import { createHash, randomBytes } from 'crypto'
import { getD1AuthDb, getSafeAuthDb } from '~/server/utils/dbAdapter'

function sha256(str: string): string {
    return createHash('sha256').update(str).digest('hex')
}

function generateRandomToken(length = 64): string {
    return randomBytes(length).toString('hex')
}

function getClientIP(event: any): string {
    const headers = getHeaders(event)
    return headers['cf-connecting-ip'] ||
        headers['x-forwarded-for']?.split(',')[0]?.trim() ||
        headers['x-real-ip'] ||
        '127.0.0.1'
}

function getUserAgent(event: any): string {
    return getHeader(event, 'user-agent') || 'unknown'
}

export default defineEventHandler(async (event) => {
    const refreshToken = getCookie(event, 'refresh_token')

    if (!refreshToken) {
        throw createError({
            statusCode: 401,
            statusMessage: 'No refresh token provided'
        })
    }

    const config = useRuntimeConfig()
    const isDev = process.env.NODE_ENV !== 'production'
    const tokenHash = sha256(refreshToken)
    const now = new Date().toISOString()

    const d1Db = getD1AuthDb(event)

    // ============================================
    // D1 Database path (production)
    // ============================================
    if (d1Db) {
        // Find valid refresh token
        const result = await d1Db.prepare(`
            SELECT rt.*, u.id as user_id, u.username, u.email, u.role, u.email_verified
            FROM refresh_tokens rt
            JOIN users u ON rt.user_id = u.id
            WHERE rt.token_hash = ? AND rt.revoked = 0 AND rt.expires_at > ?
        `).bind(tokenHash, now).first<any>()

        if (!result) {
            deleteCookie(event, 'access_token')
            deleteCookie(event, 'refresh_token')
            throw createError({
                statusCode: 401,
                statusMessage: 'Invalid or expired refresh token'
            })
        }

        // Revoke old token
        await d1Db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?')
            .bind(tokenHash).run()

        // Generate new tokens
        const accessToken = jwt.sign(
            { id: result.user_id, role: result.role, email_verified: result.email_verified === 1 },
            config.jwtSecret,
            { expiresIn: '15m' }
        )

        const newRefreshToken = generateRandomToken(64)
        const newRefreshTokenHash = sha256(newRefreshToken)
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

        await d1Db.prepare(`
            INSERT INTO refresh_tokens (id, user_id, token_hash, device_info, ip_address, expires_at, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).bind(
            crypto.randomUUID(),
            result.user_id,
            newRefreshTokenHash,
            getUserAgent(event),
            getClientIP(event),
            expiresAt,
            now
        ).run()

        setCookie(event, 'access_token', accessToken, {
            httpOnly: true,
            secure: !isDev,
            maxAge: 900,
            path: '/',
            sameSite: 'lax'
        })

        setCookie(event, 'refresh_token', newRefreshToken, {
            httpOnly: true,
            secure: !isDev,
            maxAge: 60 * 60 * 24 * 7,
            path: '/api/auth',
            sameSite: 'lax'
        })

        return { success: true, expiresIn: 900 }
    }

    // ============================================
    // SQLite path (local development)
    // ============================================
    const db = getSafeAuthDb()
    if (!db) {
        throw createError({
            statusCode: 500,
            statusMessage: 'Database not available'
        })
    }

    // Find valid refresh token
    const tokenData = await db.refreshTokens.findByHash(tokenHash)
    if (!tokenData) {
        deleteCookie(event, 'access_token')
        deleteCookie(event, 'refresh_token')
        throw createError({
            statusCode: 401,
            statusMessage: 'Invalid or expired refresh token'
        })
    }

    // Revoke old token
    await db.refreshTokens.revoke(tokenHash)

    // Generate new tokens
    const accessToken = jwt.sign(
        { id: tokenData.user.id, role: tokenData.user.role, email_verified: tokenData.user.email_verified === 1 },
        config.jwtSecret,
        { expiresIn: '15m' }
    )

    const newRefreshToken = generateRandomToken(64)
    const newRefreshTokenHash = sha256(newRefreshToken)
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

    await db.refreshTokens.create({
        user_id: tokenData.user_id,
        token_hash: newRefreshTokenHash,
        device_info: getUserAgent(event),
        ip_address: getClientIP(event),
        expires_at: expiresAt
    })

    setCookie(event, 'access_token', accessToken, {
        httpOnly: true,
        secure: !isDev,
        maxAge: 900,
        path: '/',
        sameSite: 'lax'
    })

    setCookie(event, 'refresh_token', newRefreshToken, {
        httpOnly: true,
        secure: !isDev,
        maxAge: 60 * 60 * 24 * 7,
        path: '/api/auth',
        sameSite: 'lax'
    })

    // Also update legacy token
    const legacyToken = jwt.sign({ id: tokenData.user.id, role: tokenData.user.role }, config.jwtSecret, { expiresIn: '7d' })
    setCookie(event, 'auth_token', legacyToken, {
        httpOnly: true,
        secure: !isDev,
        maxAge: 60 * 60 * 24 * 7,
        path: '/'
    })

    return { success: true, expiresIn: 900 }
})
