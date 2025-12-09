/**
 * Email Handlers for Dev Wiki Worker
 * 
 * Handles email verification codes and contact form submissions
 * using Cloudflare Email Sending API
 */

import type { Env, EmailCode, RateLimitData } from '../types'

// =====================================================
// Helper Functions
// =====================================================

/**
 * Generate a 6-digit verification code
 */
function generateVerificationCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString()
}

/**
 * Get client IP from request headers
 */
function getClientIP(request: Request): string {
    return request.headers.get('cf-connecting-ip') ||
        request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        request.headers.get('x-real-ip') ||
        '127.0.0.1'
}

/**
 * Verify Turnstile token with Cloudflare
 */
async function verifyTurnstileToken(
    token: string,
    secretKey: string,
    remoteip?: string
): Promise<boolean> {
    if (!token || !secretKey) {
        return false
    }

    try {
        const formData = new URLSearchParams()
        formData.append('secret', secretKey)
        formData.append('response', token)
        if (remoteip) {
            formData.append('remoteip', remoteip)
        }

        const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData.toString()
        })

        const data = await response.json() as { success: boolean }
        return data.success
    } catch {
        return false
    }
}

/**
 * Check rate limit using KV
 */
async function checkRateLimit(
    kv: KVNamespace,
    identifier: string,
    action: string,
    maxAttempts: number,
    windowSeconds: number
): Promise<{ allowed: boolean; remaining: number }> {
    const key = `rate_limit:${identifier}:${action}`
    const dataStr = await kv.get(key)
    const now = Date.now()

    let data: RateLimitData = dataStr
        ? JSON.parse(dataStr)
        : { count: 0, reset_at: now + windowSeconds * 1000 }

    // Reset if window expired
    if (now > data.reset_at) {
        data = { count: 0, reset_at: now + windowSeconds * 1000 }
    }

    const allowed = data.count < maxAttempts
    const remaining = Math.max(0, maxAttempts - data.count - 1)

    if (allowed) {
        data.count++
        const ttl = Math.ceil((data.reset_at - now) / 1000)
        await kv.put(key, JSON.stringify(data), { expirationTtl: ttl })
    }

    return { allowed, remaining }
}

/**
 * Store verification code in KV
 */
async function storeVerificationCode(
    kv: KVNamespace,
    email: string,
    purpose: 'register' | 'reset_password',
    ttlSeconds = 600
): Promise<string> {
    const code = generateVerificationCode()
    const data: EmailCode = {
        code,
        purpose,
        expires_at: Date.now() + ttlSeconds * 1000,
        attempts: 0
    }
    const key = `email_code:${email}:${purpose}`
    await kv.put(key, JSON.stringify(data), { expirationTtl: ttlSeconds })
    return code
}

/**
 * Verify code from KV
 */
async function verifyCode(
    kv: KVNamespace,
    email: string,
    code: string,
    purpose: 'register' | 'reset_password'
): Promise<{ valid: boolean; error?: string }> {
    const key = `email_code:${email}:${purpose}`
    const dataStr = await kv.get(key)

    if (!dataStr) {
        return { valid: false, error: 'Code expired or not found' }
    }

    const data: EmailCode = JSON.parse(dataStr)

    // Check expiration
    if (Date.now() > data.expires_at) {
        await kv.delete(key)
        return { valid: false, error: 'Code expired' }
    }

    // Check attempts (max 5)
    if (data.attempts >= 5) {
        await kv.delete(key)
        return { valid: false, error: 'Too many attempts' }
    }

    // Verify code
    if (data.code !== code) {
        data.attempts++
        await kv.put(key, JSON.stringify(data), { expirationTtl: 600 })
        return { valid: false, error: 'Invalid code' }
    }

    // Success - delete the code
    await kv.delete(key)
    return { valid: true }
}

// =====================================================
// Email Templates
// =====================================================

function getVerificationEmailHtml(code: string, purpose: 'register' | 'reset_password'): string {
    const title = purpose === 'register' ? 'Email Verification' : 'Password Reset'
    const message = purpose === 'register'
        ? 'Thank you for registering at Monkey Knows Wiki. Please use the following verification code to complete your registration:'
        : 'You have requested to reset your password. Please use the following verification code:'

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f4f4f5;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 480px; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                    <tr>
                        <td style="padding: 40px 32px;">
                            <!-- Logo -->
                            <div style="text-align: center; margin-bottom: 32px;">
                                <h1 style="margin: 0; font-size: 24px; font-weight: 700; color: #18181b;">🐵 Monkey Knows Wiki</h1>
                            </div>
                            
                            <!-- Title -->
                            <h2 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 600; color: #18181b; text-align: center;">${title}</h2>
                            
                            <!-- Message -->
                            <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #52525b; text-align: center;">
                                ${message}
                            </p>
                            
                            <!-- Code -->
                            <div style="background: linear-gradient(135deg, #18181b 0%, #3f3f46 100%); border-radius: 8px; padding: 24px; text-align: center; margin-bottom: 24px;">
                                <span style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #ffffff; font-family: 'Space Mono', monospace;">${code}</span>
                            </div>
                            
                            <!-- Expiry Notice -->
                            <p style="margin: 0 0 24px 0; font-size: 13px; color: #71717a; text-align: center;">
                                This code will expire in <strong>10 minutes</strong>.
                            </p>
                            
                            <!-- Warning -->
                            <div style="background-color: #fef3c7; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
                                <p style="margin: 0; font-size: 12px; color: #92400e;">
                                    ⚠️ If you didn't request this code, please ignore this email. Your account is safe.
                                </p>
                            </div>
                            
                            <!-- Footer -->
                            <div style="border-top: 1px solid #e4e4e7; padding-top: 24px; text-align: center;">
                                <p style="margin: 0; font-size: 12px; color: #a1a1aa;">
                                    © ${new Date().getFullYear()} Monkey Knows Wiki. All rights reserved.
                                </p>
                            </div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `.trim()
}

function getContactFormEmailHtml(data: {
    name: string
    email: string
    subject: string
    message: string
}): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>New Contact Form Submission</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f4f4f5;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                    <tr>
                        <td style="padding: 40px 32px;">
                            <!-- Header -->
                            <div style="background: linear-gradient(135deg, #18181b 0%, #3f3f46 100%); border-radius: 8px; padding: 24px; margin-bottom: 24px;">
                                <h1 style="margin: 0; font-size: 20px; font-weight: 700; color: #ffffff;">📬 New Contact Form Submission</h1>
                            </div>
                            
                            <!-- Details -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                                <tr>
                                    <td style="padding: 12px 0; border-bottom: 1px solid #e4e4e7;">
                                        <strong style="color: #71717a; font-size: 12px; text-transform: uppercase;">Name</strong>
                                        <p style="margin: 4px 0 0 0; font-size: 16px; color: #18181b;">${escapeHtml(data.name)}</p>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 12px 0; border-bottom: 1px solid #e4e4e7;">
                                        <strong style="color: #71717a; font-size: 12px; text-transform: uppercase;">Email</strong>
                                        <p style="margin: 4px 0 0 0; font-size: 16px; color: #18181b;">
                                            <a href="mailto:${escapeHtml(data.email)}" style="color: #2563eb; text-decoration: none;">${escapeHtml(data.email)}</a>
                                        </p>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 12px 0; border-bottom: 1px solid #e4e4e7;">
                                        <strong style="color: #71717a; font-size: 12px; text-transform: uppercase;">Subject</strong>
                                        <p style="margin: 4px 0 0 0; font-size: 16px; color: #18181b;">${escapeHtml(data.subject)}</p>
                                    </td>
                                </tr>
                            </table>
                            
                            <!-- Message -->
                            <div style="background-color: #f4f4f5; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
                                <strong style="color: #71717a; font-size: 12px; text-transform: uppercase; display: block; margin-bottom: 8px;">Message</strong>
                                <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #18181b; white-space: pre-wrap;">${escapeHtml(data.message)}</p>
                            </div>
                            
                            <!-- Footer -->
                            <div style="border-top: 1px solid #e4e4e7; padding-top: 24px; text-align: center;">
                                <p style="margin: 0; font-size: 12px; color: #a1a1aa;">
                                    Received at ${new Date().toISOString()} via Monkey Knows Wiki Contact Form
                                </p>
                            </div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `.trim()
}

function escapeHtml(text: string): string {
    const map: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    }
    return text.replace(/[&<>"']/g, m => map[m])
}

// =====================================================
// Request Handlers
// =====================================================

/**
 * POST /api/email/send-code
 * Send verification code to email
 */
export async function handleSendVerificationCode(
    request: Request,
    env: Env
): Promise<Response> {
    try {
        const body = await request.json() as {
            email?: string
            turnstileToken?: string
            purpose?: 'register' | 'reset_password'
        }

        const { email, turnstileToken, purpose = 'register' } = body

        // Validate email
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return Response.json(
                { error: 'Valid email is required' },
                { status: 400 }
            )
        }

        // Validate purpose
        if (!['register', 'reset_password'].includes(purpose)) {
            return Response.json(
                { error: 'Invalid purpose' },
                { status: 400 }
            )
        }

        // Verify Turnstile token
        if (env.TURNSTILE_SECRET_KEY) {
            const clientIP = getClientIP(request)
            const isValid = await verifyTurnstileToken(
                turnstileToken || '',
                env.TURNSTILE_SECRET_KEY,
                clientIP
            )
            if (!isValid) {
                return Response.json(
                    { error: 'Please complete the verification challenge' },
                    { status: 400 }
                )
            }
        }

        // Check rate limit (3 codes per email per 10 minutes)
        const emailRateLimit = await checkRateLimit(
            env.AUTH_KV,
            email,
            'send_code',
            3,
            600
        )
        if (!emailRateLimit.allowed) {
            return Response.json(
                { error: 'Too many verification code requests. Please try again later.' },
                { status: 429 }
            )
        }

        // Check IP rate limit (10 codes per IP per hour)
        const clientIP = getClientIP(request)
        const ipRateLimit = await checkRateLimit(
            env.AUTH_KV,
            clientIP,
            'send_code',
            10,
            3600
        )
        if (!ipRateLimit.allowed) {
            return Response.json(
                { error: 'Too many requests from this IP. Please try again later.' },
                { status: 429 }
            )
        }

        // Generate and store code
        const code = await storeVerificationCode(env.AUTH_KV, email, purpose)

        // Send email using Cloudflare Email Sending
        const senderEmail = env.SENDER_EMAIL || 'monkeyknows@monkeyknows.wiki'
        const senderName = env.SENDER_NAME || 'Monkey Knows Wiki'

        await env.SEND_EMAIL.send({
            to: [{ email }],
            from: { email: senderEmail, name: senderName },
            subject: purpose === 'register'
                ? 'Verify your email - Monkey Knows Wiki'
                : 'Reset your password - Monkey Knows Wiki',
            html: getVerificationEmailHtml(code, purpose)
        })

        return Response.json({
            success: true,
            message: 'Verification code sent'
        })

    } catch (error: any) {
        console.error('[Email] Send code error:', error)
        return Response.json(
            { error: 'Failed to send verification code', details: error.message },
            { status: 500 }
        )
    }
}

/**
 * POST /api/email/verify-code
 * Verify the code user entered
 */
export async function handleVerifyCode(
    request: Request,
    env: Env
): Promise<Response> {
    try {
        const body = await request.json() as {
            email?: string
            code?: string
            purpose?: 'register' | 'reset_password'
        }

        const { email, code, purpose = 'register' } = body

        if (!email || !code) {
            return Response.json(
                { error: 'Email and code are required' },
                { status: 400 }
            )
        }

        const result = await verifyCode(env.AUTH_KV, email, code, purpose)

        if (!result.valid) {
            return Response.json(
                { error: result.error || 'Invalid code' },
                { status: 400 }
            )
        }

        return Response.json({
            success: true,
            message: 'Code verified successfully'
        })

    } catch (error: any) {
        console.error('[Email] Verify code error:', error)
        return Response.json(
            { error: 'Failed to verify code', details: error.message },
            { status: 500 }
        )
    }
}

/**
 * POST /api/email/contact
 * Handle contact form submission
 */
export async function handleContactForm(
    request: Request,
    env: Env
): Promise<Response> {
    try {
        const body = await request.json() as {
            name?: string
            email?: string
            subject?: string
            message?: string
            turnstileToken?: string
        }

        const { name, email, subject, message, turnstileToken } = body

        // Validate required fields
        if (!name?.trim()) {
            return Response.json({ error: 'Name is required' }, { status: 400 })
        }
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return Response.json({ error: 'Valid email is required' }, { status: 400 })
        }
        if (!subject?.trim()) {
            return Response.json({ error: 'Subject is required' }, { status: 400 })
        }
        if (!message?.trim()) {
            return Response.json({ error: 'Message is required' }, { status: 400 })
        }

        // Verify Turnstile token
        if (env.TURNSTILE_SECRET_KEY) {
            const clientIP = getClientIP(request)
            const isValid = await verifyTurnstileToken(
                turnstileToken || '',
                env.TURNSTILE_SECRET_KEY,
                clientIP
            )
            if (!isValid) {
                return Response.json(
                    { error: 'Please complete the verification challenge' },
                    { status: 400 }
                )
            }
        }

        // Rate limit (5 submissions per email per hour)
        const rateLimit = await checkRateLimit(
            env.AUTH_KV,
            email,
            'contact_form',
            5,
            3600
        )
        if (!rateLimit.allowed) {
            return Response.json(
                { error: 'Too many submissions. Please try again later.' },
                { status: 429 }
            )
        }

        // Get forward email from environment
        const forwardEmail = env.EMAIL_FORWARD || env.CONTACT_EMAIL || 'contact@monkeyknows.wiki'
        const senderEmail = env.CONTACT_EMAIL || 'contact@monkeyknows.wiki'

        // Send email to the forward address
        await env.SEND_EMAIL.send({
            to: [{ email: forwardEmail }],
            from: { email: senderEmail, name: 'Monkey Knows Contact Form' },
            replyTo: [{ email, name }],
            subject: `[Contact Form] ${subject}`,
            html: getContactFormEmailHtml({ name, email, subject, message })
        })

        return Response.json({
            success: true,
            message: 'Your message has been sent successfully'
        })

    } catch (error: any) {
        console.error('[Email] Contact form error:', error)
        return Response.json(
            { error: 'Failed to send message', details: error.message },
            { status: 500 }
        )
    }
}

/**
 * POST /api/auth/reset-password
 * Reset user password with verification code
 */
export async function handleResetPassword(
    request: Request,
    env: Env
): Promise<Response> {
    try {
        const body = await request.json() as {
            email?: string
            code?: string
            newPassword?: string
        }

        const { email, code, newPassword } = body

        // Validate required fields
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return Response.json({ error: 'Valid email is required' }, { status: 400 })
        }
        if (!code) {
            return Response.json({ error: 'Verification code is required' }, { status: 400 })
        }
        if (!newPassword || newPassword.length < 8) {
            return Response.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
        }

        // Verify code
        const codeResult = await verifyCode(env.AUTH_KV, email, code, 'reset_password')
        if (!codeResult.valid) {
            return Response.json(
                { error: codeResult.error || 'Invalid verification code' },
                { status: 400 }
            )
        }

        // Check if DB is available
        if (!env.DB) {
            return Response.json(
                { error: 'Database not available' },
                { status: 500 }
            )
        }

        // Find user by email
        const user = await env.DB.prepare('SELECT id FROM users WHERE email = ?')
            .bind(email)
            .first()

        if (!user) {
            return Response.json(
                { error: 'User not found' },
                { status: 404 }
            )
        }

        // Hash new password using Web Crypto API (bcrypt not available in Workers)
        // For production, consider using @noble/hashes or similar
        const encoder = new TextEncoder()
        const data = encoder.encode(newPassword)
        const hashBuffer = await crypto.subtle.digest('SHA-256', data)
        const hashArray = Array.from(new Uint8Array(hashBuffer))
        const hashedPassword = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')

        // Update password in database
        const now = new Date().toISOString()
        await env.DB.prepare(`
            UPDATE users SET password = ?, updated_at = ? WHERE email = ?
        `).bind(hashedPassword, now, email).run()

        return Response.json({
            success: true,
            message: 'Password reset successfully'
        })

    } catch (error: any) {
        console.error('[Auth] Reset password error:', error)
        return Response.json(
            { error: 'Failed to reset password', details: error.message },
            { status: 500 }
        )
    }
}

