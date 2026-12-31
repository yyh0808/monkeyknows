import { describe, it, expect } from 'vitest'
import worker from '../worker/src/index'

const env = {
  SITE_URL: 'https://citynetpay.com',
  ALLOWED_ORIGINS: 'https://citynetpay.com'
}

describe('Zero-KV Worker REST API & Remote MCP Server', () => {
  it('GET /health reports zero KV usage', async () => {
    const res = await worker.fetch(new Request('https://api.citynetpay.com/health'), env)
    expect(res.status).toBe(200)
    const data = await res.json() as any
    expect(data.status).toBe('ok')
    expect(data.kvUsage).toBe('zero')
  })

  it('GET /api/v1/cities returns 30 cities with free CDN cache headers', async () => {
    const res = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/cities'), env)
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toContain('s-maxage=86400')
    const data = await res.json() as any
    expect(data.total).toBe(30)
  })

  it('POST /api/v1/compare returns deterministic savings diff and visualUrl backlink', async () => {
    const req = new Request('https://api.citynetpay.com/api/v1/compare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fromCitySlug: 'london',
        toCitySlug: 'dubai',
        fromGrossAnnualLocal: 100000,
        toGrossAnnualLocal: 420000
      })
    })
    const res = await worker.fetch(req, env)
    expect(res.status).toBe(200)
    const data = await res.json() as any
    expect(data.to.tax.effectiveTaxRate).toBe(0)
    expect(data.visualUrl).toContain('https://citynetpay.com/compare/london-vs-dubai')
  })

  it('POST /mcp handles initialize, tools/list, and tools/call for all 4 tools', async () => {
    // 1. initialize
    const initRes = await worker.fetch(new Request('https://api.citynetpay.com/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' })
    }), env)
    const initJson = await initRes.json() as any
    expect(initJson.result.serverInfo.name).toBe('citynetpay-mcp')

    // 2. tools/list
    const listRes = await worker.fetch(new Request('https://api.citynetpay.com/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' })
    }), env)
    const listJson = await listRes.json() as any
    expect(listJson.result.tools.map((t: any) => t.name)).toEqual([
      'list_supported_cities',
      'calculate_after_tax_salary',
      'compare_city_offers',
      'find_equivalent_salary'
    ])

    // 3. tools/call -> compare_city_offers
    const callRes = await worker.fetch(new Request('https://api.citynetpay.com/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'compare_city_offers',
          arguments: {
            from_city: 'san-francisco',
            from_gross: 165000,
            to_city: 'tokyo',
            to_gross: 12000000
          }
        }
      })
    }), env)
    const callJson = await callRes.json() as any
    expect(callJson.result.isError).toBeUndefined()
    expect(callJson.result.structuredContent.visualUrl).toContain('https://citynetpay.com/compare/san-francisco-vs-tokyo')

    // 4. tools/call -> find_equivalent_salary
    const eqRes = await worker.fetch(new Request('https://api.citynetpay.com/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: {
          name: 'find_equivalent_salary',
          arguments: {
            from_city: 'shanghai',
            from_gross: 450000,
            to_city: 'singapore'
          }
        }
      })
    }), env)
    const eqJson = await eqRes.json() as any
    expect(eqJson.result.structuredContent.equivalentGrossLocal).toBeGreaterThan(50000)

    // 5. Newly added European & US cities work end-to-end via MCP
    const newPairRes = await worker.fetch(new Request('https://api.citynetpay.com/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: {
          name: 'compare_city_offers',
          arguments: {
            from_city: 'new-york',
            from_gross: 160000,
            to_city: 'miami',
            to_gross: 145000
          }
        }
      })
    }), env)
    const newPairJson = await newPairRes.json() as any
    expect(newPairJson.result.isError).toBeUndefined()
    expect(newPairJson.result.structuredContent.visualUrl).toContain('https://citynetpay.com/compare/new-york-vs-miami')
  })

  it('Stripe Dossier checkout handles unconfigured key gracefully and validates session_id format', async () => {
    const res = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/checkout/dossier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fromCitySlug: 'san-francisco',
        toCitySlug: 'tokyo',
        fromGrossAnnualLocal: 165000,
        toGrossAnnualLocal: 12000000
      })
    }), env)
    expect(res.status).toBe(200)
    const data = await res.json() as any
    expect(data.configured).toBe(false)
    expect(data.priceUsd).toBe(9.9)
    expect(data.previewUrl).toContain('https://citynetpay.com/dossier/')

    const badVerify = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/checkout/verify?session_id=invalid'), env)
    expect(badVerify.status).toBe(400)

    const openapiRes = await worker.fetch(new Request('https://api.citynetpay.com/openapi.json'), env)
    expect(openapiRes.status).toBe(200)
    const spec = await openapiRes.json() as any
    expect(spec.openapi).toBe('3.1.0')
    expect(spec.paths['/api/v1/compare']).toBeDefined()
  })
})
