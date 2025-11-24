/**
 * GitHub OAuth Callback
 * GET /api/auth/oauth/github/callback
 *
 * Handles GitHub OAuth callback and creates/logs in user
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

interface GitHubUser {
  id: number
  login: string
  email: string | null
  avatar_url: string
  name: string | null
}

interface GitHubEmail {
  email: string
  primary: boolean
  verified: boolean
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
    if (!stateData || stateData.provider !== 'github') {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid or expired OAuth state'
      })
    }
    redirectUrl = stateData.redirect_url
  } else {
    // Local dev: decode state
    try {
      const decoded = JSON.parse(Buffer.from(state as string, 'base64').toString())
      redirectUrl = decoded.redirect_url || '/'
    } catch {
      redirectUrl = '/'
    }
  }

  // Exchange code for access token
  const tokenResponse = await $fetch<{ access_token: string }>('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: {
      client_id: config.githubClientId,
      client_secret: config.githubClientSecret,
      code
    }
  })

  if (!tokenResponse.access_token) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Failed to get access token from GitHub'
    })
  }

  // Get user info from GitHub
  const githubUser = await $fetch<GitHubUser>('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${tokenResponse.access_token}`,
      Accept: 'application/vnd.github.v3+json'
    }
  })

  // Get user emails if email is not public
  let email = githubUser.email
  if (!email) {
    const emails = await $fetch<GitHubEmail[]>('https://api.github.com/user/emails', {
      headers: {
        Authorization: `Bearer ${tokenResponse.access_token}`,
        Accept: 'application/vnd.github.v3+json'
      }
    })
    const primaryEmail = emails.find(e => e.primary && e.verified)
    email = primaryEmail?.email || emails[0]?.email || null
  }

  if (!email) {
    throw createError({
      statusCode: 400,
      statusMessage: 'No email found in GitHub account'
    })
  }

  const d1Db = getD1AuthDb(event)

  if (d1Db) {
    // Check if user exists with this OAuth provider
    let user = await findUserByOAuth(d1Db, 'github', githubUser.id.toString())

    if (!user) {
      // Check if user exists with this email
      user = await findUserByEmail(d1Db, email)

      if (user) {
        // Link existing account with OAuth
        await d1Db.prepare(`
          UPDATE users SET oauth_provider = ?, oauth_provider_id = ?, avatar_url = COALESCE(avatar_url, ?), updated_at = ?
          WHERE id = ?
        `).bind('github', githubUser.id.toString(), githubUser.avatar_url, new Date().toISOString(), user.id).run()

        // Refresh user data
        user = await findUserByEmail(d1Db, email)
      } else {
        // Create new user
        const username = await generateUniqueUsername(d1Db, githubUser.login)
        user = await createUser(d1Db, {
          username,
          email,
          oauth_provider: 'github',
          oauth_provider_id: githubUser.id.toString(),
          avatar_url: githubUser.avatar_url,
          email_verified: true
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

  // Local dev fallback - basic implementation
  throw createError({
    statusCode: 500,
    statusMessage: 'OAuth requires D1 database in production'
  })
})

// Helper to generate unique username
async function generateUniqueUsername(db: D1Database, baseUsername: string): Promise<string> {
  // Clean username
  let username = baseUsername.replace(/[^a-zA-Z0-9_]/g, '').substring(0, 17)

  const existing = await db.prepare('SELECT username FROM users WHERE username = ?').bind(username).first()
  if (!existing) return username

  // Add random suffix
  for (let i = 0; i < 10; i++) {
    const suffix = Math.floor(Math.random() * 1000)
    const newUsername = `${username}${suffix}`
    const exists = await db.prepare('SELECT username FROM users WHERE username = ?').bind(newUsername).first()
    if (!exists) return newUsername
  }

  return `${username}${Date.now()}`
}
