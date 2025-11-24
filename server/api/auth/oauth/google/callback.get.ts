/**
 * Google OAuth Callback
 * GET /api/auth/oauth/google/callback
 *
 * Handles Google OAuth callback and creates/logs in user
 */
import {
  getKV,
  verifyOAuthState,
  findUserByEmail,
  findUserByOAuth,
  createUser,
  updateLastLogin,
  generateTokenPair
} from '~/server/utils/auth'
import { getD1AuthDb } from '~/server/utils/dbAdapter'

interface GoogleTokenResponse {
  access_token: string
  id_token: string
  expires_in: number
  token_type: string
}

interface GoogleUserInfo {
  sub: string
  email: string
  email_verified: boolean
  name: string
  picture: string
  given_name?: string
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const query = getQuery(event)
  const { code, state } = query

  if (!code || !state) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Missing code or state parameter'
    })
  }

  const kv = getKV(event)
  let redirectUrl = '/'

  // Verify OAuth state
  if (kv) {
    const stateData = await verifyOAuthState(kv, state as string)
    if (!stateData || stateData.provider !== 'google') {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid or expired OAuth state'
      })
    }
    redirectUrl = stateData.redirect_url
  } else {
    try {
      const decoded = JSON.parse(Buffer.from(state as string, 'base64').toString())
      redirectUrl = decoded.redirect_url || '/'
    } catch {
      redirectUrl = '/'
    }
  }

  // Exchange code for tokens
  const tokenResponse = await $fetch<GoogleTokenResponse>('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      code: code as string,
      client_id: config.googleClientId,
      client_secret: config.googleClientSecret,
      redirect_uri: `${getRequestURL(event).origin}/api/auth/oauth/google/callback`,
      grant_type: 'authorization_code'
    }).toString()
  })

  if (!tokenResponse.access_token) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Failed to get access token from Google'
    })
  }

  // Get user info from Google
  const googleUser = await $fetch<GoogleUserInfo>('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: {
      Authorization: `Bearer ${tokenResponse.access_token}`
    }
  })

  if (!googleUser.email) {
    throw createError({
      statusCode: 400,
      statusMessage: 'No email found in Google account'
    })
  }

  const d1Db = getD1AuthDb(event)

  if (d1Db) {
    // Check if user exists with this OAuth provider
    let user = await findUserByOAuth(d1Db, 'google', googleUser.sub)

    if (!user) {
      // Check if user exists with this email
      user = await findUserByEmail(d1Db, googleUser.email)

      if (user) {
        // Link existing account with OAuth
        await d1Db.prepare(`
          UPDATE users SET oauth_provider = ?, oauth_provider_id = ?, avatar_url = COALESCE(avatar_url, ?), updated_at = ?
          WHERE id = ?
        `).bind('google', googleUser.sub, googleUser.picture, new Date().toISOString(), user.id).run()

        user = await findUserByEmail(d1Db, googleUser.email)
      } else {
        // Create new user
        const username = await generateUniqueUsername(d1Db, googleUser.name || googleUser.email.split('@')[0])
        user = await createUser(d1Db, {
          username,
          email: googleUser.email,
          oauth_provider: 'google',
          oauth_provider_id: googleUser.sub,
          avatar_url: googleUser.picture,
          email_verified: googleUser.email_verified
        })
      }
    }

    // Update last login
    await updateLastLogin(d1Db, user!.id)

    // Generate tokens
    const tokens = await generateTokenPair(
      d1Db,
      user!,
      event,
      config.jwtSecret,
      parseInt(config.public?.accessTokenExpires as string) || 900,
      parseInt(config.public?.refreshTokenExpires as string) || 604800
    )

    // Set cookies
    setCookie(event, 'access_token', tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: tokens.expiresIn,
      path: '/',
      sameSite: 'lax'
    })

    setCookie(event, 'refresh_token', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7,
      path: '/api/auth',
      sameSite: 'lax'
    })

    return sendRedirect(event, redirectUrl)
  }

  throw createError({
    statusCode: 500,
    statusMessage: 'OAuth requires D1 database in production'
  })
})

async function generateUniqueUsername(db: D1Database, baseName: string): Promise<string> {
  let username = baseName.replace(/[^a-zA-Z0-9_]/g, '').substring(0, 17)
  if (!username) username = 'user'

  const existing = await db.prepare('SELECT username FROM users WHERE username = ?').bind(username).first()
  if (!existing) return username

  for (let i = 0; i < 10; i++) {
    const suffix = Math.floor(Math.random() * 1000)
    const newUsername = `${username}${suffix}`
    const exists = await db.prepare('SELECT username FROM users WHERE username = ?').bind(newUsername).first()
    if (!exists) return newUsername
  }

  return `${username}${Date.now()}`
}
