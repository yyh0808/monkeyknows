/**
 * Login API Endpoint
 * POST /api/auth/login
 *
 * Supports both local SQLite (dev) and Cloudflare D1 (production)
 */
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { createHash, randomBytes } from 'crypto'
import { authDb, getD1AuthDb, getSafeAuthDb } from '~/server/utils/dbAdapter'

// Helper functions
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

// Simple captcha verification (can be enhanced)
function verifyCaptchaToken(token: string): boolean {
    if (!token) return false
    try {
        const decoded = atob(token)
        const [timestamp] = decoded.split(':')
        const tokenTime = parseInt(timestamp)
        const now = Date.now()
        // Valid for 5 minutes
        return now - tokenTime < 5 * 60 * 1000
    } catch {
        return false
    }
}

export default defineEventHandler(async (event) => {
    const body = await readBody(event)
    const { email, password, captchaToken } = body

    // Validate required fields
    if (!email || !password) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Email and password are required'
        })
    }

    // Verify captcha token (skip in dev if not provided)
    const isDev = process.env.NODE_ENV !== 'production'
    if (!isDev && (!captchaToken || !verifyCaptchaToken(captchaToken))) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Please complete the slider verification'
        })
    }

    const config = useRuntimeConfig()

    // Check for D1 database (Cloudflare Workers environment)
    const d1Db = getD1AuthDb(event)

    // ============================================
    // D1 Database path (production)
    // ============================================
    if (d1Db) {
        // Find user by email or username
        let user = await d1Db.prepare('SELECT * FROM users WHERE email = ? OR username = ?')
            .bind(email, email).first()

        if (!user) {
            throw createError({
                statusCode: 401,
                statusMessage: 'Invalid credentials'
            })
        }

        // Verify password
        if (!user.password) {
            throw createError({
                statusCode: 401,
                statusMessage: 'Please login with OAuth provider'
            })
        }

        const isValid = await bcrypt.compare(password, user.password as string)
        if (!isValid) {
            throw createError({
                statusCode: 401,
                statusMessage: 'Invalid credentials'
            })
        }

        // Update last login
        const now = new Date().toISOString()
        await d1Db.prepare(`
            UPDATE users SET last_login_at = ?, login_count = login_count + 1, updated_at = ? WHERE id = ?
        `).bind(now, now, user.id).run()

        // Generate tokens
        const accessToken = jwt.sign(
            { id: user.id, role: user.role, email_verified: user.email_verified === 1 },
            config.jwtSecret,
            { expiresIn: '15m' }
        )

        const refreshToken = generateRandomToken(64)
        const refreshTokenHash = sha256(refreshToken)
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

        // Store refresh token
        await d1Db.prepare(`
            INSERT INTO refresh_tokens (id, user_id, token_hash, device_info, ip_address, expires_at, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).bind(
            crypto.randomUUID(),
            user.id,
            refreshTokenHash,
            getUserAgent(event),
            getClientIP(event),
            expiresAt,
            now
        ).run()

        // Set cookies
        setCookie(event, 'access_token', accessToken, {
            httpOnly: true,
            secure: !isDev,
            maxAge: 900,
            path: '/',
            sameSite: 'lax'
        })

        setCookie(event, 'refresh_token', refreshToken, {
            httpOnly: true,
            secure: !isDev,
            maxAge: 60 * 60 * 24 * 7,
            path: '/api/auth',
            sameSite: 'lax'
        })

        return {
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                avatar_url: user.avatar_url,
                email_verified: user.email_verified === 1
            },
            expiresIn: 900
        }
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

    // Find user by email or username
    const user = await db.users.findOne(u => u.email === email || u.username === email)
    if (!user) {
        throw createError({
            statusCode: 401,
            statusMessage: 'Invalid credentials'
        })
    }

    // Verify password
    if (!user.password) {
        throw createError({
            statusCode: 401,
            statusMessage: 'Please login with OAuth provider'
        })
    }

    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) {
        throw createError({
            statusCode: 401,
            statusMessage: 'Invalid credentials'
        })
    }

    // Update last login
    await db.users.updateLastLogin(user.id)

    // Generate access token
    const accessToken = jwt.sign(
        { id: user.id, role: user.role, email_verified: user.email_verified === 1 },
        config.jwtSecret,
        { expiresIn: '15m' }
    )

    // Generate and store refresh token
    const refreshToken = generateRandomToken(64)
    const refreshTokenHash = sha256(refreshToken)
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

    await db.refreshTokens.create({
        user_id: user.id,
        token_hash: refreshTokenHash,
        device_info: getUserAgent(event),
        ip_address: getClientIP(event),
        expires_at: expiresAt
    })

    // Set cookies
    setCookie(event, 'access_token', accessToken, {
        httpOnly: true,
        secure: !isDev,
        maxAge: 900,
        path: '/',
        sameSite: 'lax'
    })

    setCookie(event, 'refresh_token', refreshToken, {
        httpOnly: true,
        secure: !isDev,
        maxAge: 60 * 60 * 24 * 7,
        path: '/api/auth',
        sameSite: 'lax'
    })

    // Also set legacy cookie for backward compatibility
    const legacyToken = jwt.sign({ id: user.id, role: user.role }, config.jwtSecret, { expiresIn: '7d' })
    setCookie(event, 'auth_token', legacyToken, {
        httpOnly: true,
        secure: !isDev,
        maxAge: 60 * 60 * 24 * 7,
        path: '/'
    })

    return {
        user: {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
            avatar_url: user.avatar_url,
            email_verified: user.email_verified === 1
        },
        expiresIn: 900
    }
})
