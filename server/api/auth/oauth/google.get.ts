/**
 * Google OAuth Initialization
 * GET /api/auth/oauth/google
 *
 * Redirects to Google OAuth authorization page
 */
import { getKV, storeOAuthState } from '~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const query = getQuery(event)
  const redirectUrl = (query.redirect as string) || '/'

  const clientId = config.googleClientId
  if (!clientId) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Google OAuth not configured'
    })
  }

  const kv = getKV(event)
  let state = ''

  if (kv) {
    state = await storeOAuthState(kv, 'google', redirectUrl)
  } else {
    state = Buffer.from(JSON.stringify({ redirect_url: redirectUrl })).toString('base64')
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${getRequestURL(event).origin}/api/auth/oauth/google/callback`,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    access_type: 'offline',
    prompt: 'consent'
  })

  return sendRedirect(event, `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`)
})
