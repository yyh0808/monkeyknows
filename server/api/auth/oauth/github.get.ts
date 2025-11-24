/**
 * GitHub OAuth Initialization
 * GET /api/auth/oauth/github
 *
 * Redirects to GitHub OAuth authorization page
 */
import { getKV, storeOAuthState } from '~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const query = getQuery(event)
  const redirectUrl = (query.redirect as string) || '/'

  const clientId = config.githubClientId
  if (!clientId) {
    throw createError({
      statusCode: 500,
      statusMessage: 'GitHub OAuth not configured'
    })
  }

  const kv = getKV(event)
  let state = ''

  if (kv) {
    // Store OAuth state in KV for CSRF protection
    state = await storeOAuthState(kv, 'github', redirectUrl)
  } else {
    // For local dev, use simple state
    state = Buffer.from(JSON.stringify({ redirect_url: redirectUrl })).toString('base64')
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${getRequestURL(event).origin}/api/auth/oauth/github/callback`,
    scope: 'read:user user:email',
    state
  })

  return sendRedirect(event, `https://github.com/login/oauth/authorize?${params.toString()}`)
})
