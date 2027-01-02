/**
 * CityNetPay Worker — Zero-KV Edge API & Remote MCP Server
 */
import {
  handleCalculateTax,
  handleCompanySalary,
  handleCompareCities,
  handleCompareCompanyOffers,
  handleListCities,
  handleRoleBenchmark,
  handleSearchSponsors
} from './handlers/api'
import { handleAlertSubscribe } from './handlers/alerts'
import { handleCreateDossierCheckout, handleVerifyDossierCheckout } from './handlers/checkout'
import { handleDownloadVerifiedCsv } from './handlers/exports'
import { handleOpenApiSpec } from './handlers/openapi'
import { handleMcpRequest } from './mcp/server'
import { addCorsHeaders, handlePreflight, parseAllowedOrigins, type CorsConfig } from './middleware/cors'
import type { Env } from './types'

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const { pathname } = url
    const method = request.method

    // Public read/compute APIs & MCP allow cross-origin agent/browser access
    const isPublicCompute = pathname.startsWith('/api/v1/') || pathname === '/mcp' || pathname === '/health' || pathname === '/openapi.json'
    const corsConfig: CorsConfig = {
      allowedOrigins: isPublicCompute ? ['*'] : parseAllowedOrigins(env.ALLOWED_ORIGINS),
      allowedMethods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Mcp-Session-Id', 'Accept'],
      maxAge: 86400
    }

    if (method === 'OPTIONS') {
      return handlePreflight(request, corsConfig)
    }

    let response: Response
    try {
      response = await routeRequest(request, env, pathname, method)
    } catch (err: any) {
      console.error('[CityNetPay Worker] Error:', err)
      response = Response.json(
        { error: 'Internal server error', message: err?.message || 'Unknown error' },
        { status: 500 }
      )
    }

    return addCorsHeaders(response, request, corsConfig)
  }
}

async function routeRequest(
  request: Request,
  env: Env,
  pathname: string,
  method: string
): Promise<Response> {
  if (pathname === '/api/v1/cities' && method === 'GET') {
    return handleListCities(request, env)
  }

  if (pathname === '/api/v1/tax' && method === 'POST') {
    return handleCalculateTax(request, env)
  }

  if (pathname === '/api/v1/compare' && method === 'POST') {
    return handleCompareCities(request, env)
  }

  if (pathname === '/api/v1/roles' && method === 'GET') {
    return handleRoleBenchmark(request, env)
  }

  if (pathname === '/api/v1/companies' && method === 'GET') {
    return handleCompanySalary(request, env)
  }

  if (pathname === '/api/v1/compare-companies' && method === 'GET') {
    return handleCompareCompanyOffers(request, env)
  }

  if (pathname === '/api/v1/sponsors' && method === 'GET') {
    return handleSearchSponsors(request, env)
  }

  if (pathname === '/api/v1/exports/csv' && method === 'GET') {
    return handleDownloadVerifiedCsv(request, env)
  }

  if (pathname === '/api/v1/alerts/subscribe' && method === 'POST') {
    return handleAlertSubscribe(request, env)
  }

  if (pathname === '/api/v1/checkout/dossier' && method === 'POST') {
    return handleCreateDossierCheckout(request, env)
  }

  if (pathname === '/api/v1/checkout/verify' && method === 'GET') {
    return handleVerifyDossierCheckout(request, env)
  }

  if (pathname === '/mcp' && (method === 'POST' || method === 'GET')) {
    return handleMcpRequest(request, env)
  }

  if (pathname === '/openapi.json' && method === 'GET') {
    return handleOpenApiSpec(request, env)
  }

  if (pathname === '/health' || pathname === '/') {
    return Response.json({
      status: 'ok',
      service: 'citynetpay-worker',
      kvUsage: 'zero',
      stripeConfigured: Boolean(env.STRIPE_SECRET_KEY),
      endpoints: [
        '/api/v1/cities',
        '/api/v1/tax',
        '/api/v1/compare',
        '/api/v1/roles',
        '/api/v1/companies',
        '/api/v1/compare-companies',
        '/api/v1/sponsors',
        '/api/v1/exports/csv',
        '/api/v1/alerts/subscribe',
        '/api/v1/checkout/dossier',
        '/api/v1/checkout/verify',
        '/mcp',
        '/openapi.json'
      ],
      timestamp: new Date().toISOString()
    })
  }

  return Response.json({ error: 'Not found' }, { status: 404 })
}
