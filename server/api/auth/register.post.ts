/**
 * Register API Endpoint
 * POST /api/auth/register
 *
 * Supports both local SQLite (dev) and Cloudflare D1 (production)
 */
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { createHash, randomBytes } from 'crypto'
import { getD1AuthDb, getSafeAuthDb } from '~/server/utils/dbAdapter'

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

function verifyCaptchaToken(token: string): boolean {
    if (!token) return false
    try {
        const decoded = atob(token)
        const [timestamp] = decoded.split(':')
        const tokenTime = parseInt(timestamp)
        const now = Date.now()
        return now - tokenTime < 5 * 60 * 1000
    } catch {
        return false
    }
}

export default defineEventHandler(async (event) => {
    const body = await readBody(event)
    const { username, email, password, captchaToken } = body

    // Validate required fields
    if (!username || !email || !password) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Username, email and password are required'
        })
    }

    // Validate username format
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Username must be 3-20 characters, alphanumeric and underscore only'
        })
    }

    // Validate email format
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Invalid email format'
        })
    }

    // Validate password strength
    if (password.length < 8) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Password must be at least 8 characters'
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
    const hashedPassword = await bcrypt.hash(password, 10)
    const now = new Date().toISOString()

    // Check for D1 database (Cloudflare Workers environment)
    const d1Db = getD1AuthDb(event)

    // ============================================
    // D1 Database path (production)
    // ============================================
    if (d1Db) {
        // Check if user exists
        const existingEmail = await d1Db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first()
        if (existingEmail) {
            throw createError({
                statusCode: 409,
                statusMessage: 'Email already registered'
            })
        }

        const existingUsername = await d1Db.prepare('SELECT id FROM users WHERE username = ?').bind(username).first()
        if (existingUsername) {
            throw createError({
                statusCode: 409,
                statusMessage: 'Username already taken'
            })
        }

        // Create user
        const userId = crypto.randomUUID()
        await d1Db.prepare(`
            INSERT INTO users (id, username, email, password, role, email_verified, login_count, created_at, updated_at)
            VALUES (?, ?, ?, ?, 'user', 0, 0, ?, ?)
        `).bind(userId, username, email, hashedPassword, now, now).run()

        // Generate tokens
        const accessToken = jwt.sign(
            { id: userId, role: 'user', email_verified: false },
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
            userId,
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
                id: userId,
                username,
                email,
                role: 'user',
                avatar_url: null,
                email_verified: false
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

    // Check if user exists
    const existingUser = await db.users.findOne(u => u.email === email || u.username === username)
    if (existingUser) {
        if (existingUser.email === email) {
            throw createError({
                statusCode: 409,
                statusMessage: 'Email already registered'
            })
        }
        throw createError({
            statusCode: 409,
            statusMessage: 'Username already taken'
        })
    }

    // Create user
    const user = await db.users.create({
        username,
        email,
        password: hashedPassword,
        role: 'user',
        email_verified: 0
    })

    // Generate access token
    const accessToken = jwt.sign(
        { id: user.id, role: user.role, email_verified: false },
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
