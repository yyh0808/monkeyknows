/**
 * Send Email Verification Code API
 * POST /api/auth/send-code
 *
 * Sends a 6-digit verification code to the user's email
 * Stores the code in Cloudflare KV with TTL
 */
import { getKV, storeEmailCode, checkRateLimit, getClientIP, verifyCaptchaToken } from '~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { email, captchaToken } = body

  if (!email) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Email is required'
    })
  }

  // Validate email format
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid email format'
    })
  }

  // Verify captcha
  if (!captchaToken || !verifyCaptchaToken(captchaToken)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Please complete the slider verification'
    })
  }

  const kv = getKV(event)
  const clientIP = getClientIP(event)

  if (!kv) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Email verification requires KV storage'
    })
  }

  // Rate limiting - 3 codes per email per 10 minutes
  const emailRateLimit = await checkRateLimit(kv, email, 'send_code', 3, 600)
  if (!emailRateLimit.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: 'Too many verification code requests. Please try again later.'
    })
  }

  // Rate limiting - 10 codes per IP per hour
  const ipRateLimit = await checkRateLimit(kv, clientIP, 'send_code', 10, 3600)
  if (!ipRateLimit.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: 'Too many requests from this IP. Please try again later.'
    })
  }

  // Generate and store code
  const code = await storeEmailCode(kv, email, 600) // 10 minutes TTL

  // Send email using Resend or other email service
  const config = useRuntimeConfig()

  if (config.resendApiKey) {
    try {
      await $fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: {
          from: 'Dev Wiki <noreply@yourdomain.com>',
          to: email,
          subject: 'Your verification code',
          html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
              <h2>Email Verification</h2>
              <p>Your verification code is:</p>
              <div style="background: #f4f4f4; padding: 20px; text-align: center; font-size: 32px; letter-spacing: 8px; font-weight: bold;">
                ${code}
              </div>
              <p style="color: #666; margin-top: 20px;">
                This code will expire in 10 minutes.
              </p>
              <p style="color: #999; font-size: 12px;">
                If you didn't request this code, please ignore this email.
              </p>
            </div>
          `
        }
      })
    } catch (error) {
      console.error('Failed to send email:', error)
      throw createError({
        statusCode: 500,
        statusMessage: 'Failed to send verification email'
      })
    }
  } else {
    // Development mode - log the code
    console.log(`[DEV] Email verification code for ${email}: ${code}`)
  }

  return {
    success: true,
    message: 'Verification code sent'
  }
})
