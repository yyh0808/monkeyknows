/**
 * Cloudflare Turnstile Server-Side Verification Utility
 * 
 * This utility handles server-side verification of Turnstile tokens.
 * In development mode, verification is bypassed for easier testing.
 */

interface TurnstileVerifyResponse {
    success: boolean
    'error-codes'?: string[]
    challenge_ts?: string
    hostname?: string
}

/**
 * Verify a Turnstile token with Cloudflare's API
 * 
 * @param token - The Turnstile token from the client
 * @param remoteip - Optional: The user's IP address for additional validation
 * @returns Promise<boolean> - True if verification succeeds, false otherwise
 */
export async function verifyTurnstileToken(
    token: string,
    remoteip?: string
): Promise<boolean> {
    const config = useRuntimeConfig()
    const isDev = process.env.NODE_ENV !== 'production'

    // In development mode, bypass verification if no secret key is configured
    // This allows testing without setting up Turnstile
    if (isDev && !config.turnstileSecretKey) {
        console.log('[Turnstile] Development mode: Bypassing verification (no secret key configured)')
        return true
    }

    // If no token provided, fail verification
    if (!token) {
        console.warn('[Turnstile] No token provided')
        return false
    }

    // In development with test keys, accept any token
    if (isDev && config.turnstileSecretKey === '1x0000000000000000000000000000000AA') {
        console.log('[Turnstile] Development mode: Using test keys, accepting token')
        return true
    }

    try {
        const secretKey = config.turnstileSecretKey

        if (!secretKey) {
            console.error('[Turnstile] Secret key not configured')
            return false
        }

        // Verify token with Cloudflare's siteverify endpoint
        const formData = new URLSearchParams()
        formData.append('secret', secretKey)
        formData.append('response', token)
        if (remoteip) {
            formData.append('remoteip', remoteip)
        }

        const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: formData.toString(),
        })

        if (!response.ok) {
            console.error('[Turnstile] Verification request failed:', response.status)
            return false
        }

        const data = await response.json() as TurnstileVerifyResponse

        if (!data.success) {
            console.warn('[Turnstile] Verification failed:', data['error-codes'])
            return false
        }

        console.log('[Turnstile] Verification successful')
        return true

    } catch (error) {
        console.error('[Turnstile] Verification error:', error)
        return false
    }
}

/**
 * Get client IP address from request headers
 * Useful for passing to Turnstile verification
 */
export function getClientIP(event: any): string {
    const headers = getHeaders(event)
    return headers['cf-connecting-ip'] ||
        headers['x-forwarded-for']?.split(',')[0]?.trim() ||
        headers['x-real-ip'] ||
        '127.0.0.1'
}
