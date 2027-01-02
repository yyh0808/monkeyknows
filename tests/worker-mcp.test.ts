import { describe, it, expect, beforeEach } from 'vitest'
import worker from '../worker/src/index'
import { _resetRiskBucketsForTest } from '../worker/src/middleware/risk'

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
      'find_equivalent_salary',
      'get_role_salary_benchmark',
      'get_company_h1b_salary',
      'compare_company_offers',
      'search_visa_sponsors'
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

    // 6. Role salary benchmark tool (#5)
    const roleRes = await worker.fetch(new Request('https://api.citynetpay.com/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 6,
        method: 'tools/call',
        params: {
          name: 'get_role_salary_benchmark',
          arguments: {
            role_slug: 'ai-ml-engineer',
            level: 'p75'
          }
        }
      })
    }), env)
    const roleJson = await roleRes.json() as any
    expect(roleJson.result.isError).toBeUndefined()
    expect(roleJson.result.structuredContent.rankings.length).toBe(10)
    expect(roleJson.result.structuredContent.visualUrl).toContain('https://citynetpay.com/role/ai-ml-engineer/')

    // 7. Company H-1B salary tool (#6) with Offer Grader & Dossier conversion link
    const compRes = await worker.fetch(new Request('https://api.citynetpay.com/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 7,
        method: 'tools/call',
        params: {
          name: 'get_company_h1b_salary',
          arguments: { company_query: 'anthropic', band: 'median', offer_usd: 260000 }
        }
      })
    }), env)
    const compJson = await compRes.json() as any
    expect(compJson.result.isError).toBeUndefined()
    expect(compJson.result.structuredContent.usHubs.length).toBe(8)
    expect(compJson.result.structuredContent.visualUrl).toContain('https://citynetpay.com/company/anthropic/')
    expect(compJson.result.structuredContent.dossierUrl).toContain('https://citynetpay.com/dossier/')
    expect(compJson.result.structuredContent.offerGrade.fiveYearGapToP75Usd).toBeGreaterThan(0)

    // 8. Company-vs-Company Offer PK tool (#7)
    const pkRes = await worker.fetch(new Request('https://api.citynetpay.com/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 8,
        method: 'tools/call',
        params: {
          name: 'compare_company_offers',
          arguments: { company_a: 'openai', company_b: 'anthropic', city_a: 'san-francisco', city_b: 'austin', base_a_usd: 255000, base_b_usd: 260000 }
        }
      })
    }), env)
    const pkJson = await pkRes.json() as any
    expect(pkJson.result.isError).toBeUndefined()
    expect(pkJson.result.structuredContent.visualUrl).toContain('https://citynetpay.com/company-vs/openai-opco-vs-anthropic/')
    expect(pkJson.result.structuredContent.dossierUrl).toContain('https://citynetpay.com/dossier/')
    expect(pkJson.result.structuredContent.winner).toBe('b')

    // 9. Visa Sponsor Search tool (#8) — US & UK
    const spRes = await worker.fetch(new Request('https://api.citynetpay.com/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 9,
        method: 'tools/call',
        params: {
          name: 'search_visa_sponsors',
          arguments: { dataset: 'uk', city: 'london' }
        }
      })
    }), env)
    const spJson = await spRes.json() as any
    expect(spJson.result.isError).toBeUndefined()
    expect(spJson.result.structuredContent.totalMatched).toBeGreaterThan(500)
    expect(spJson.result.structuredContent.exportUrl).toContain('https://citynetpay.com/sponsors/?dataset=uk')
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

    const passRes = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/checkout/dossier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tier: 'pass30d', fromCitySlug: 'london', toCitySlug: 'zurich' })
    }), env)
    expect(passRes.status).toBe(200)
    expect((await passRes.json() as any).priceUsd).toBe(19.9)

    const agencyRes = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/checkout/dossier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tier: 'agency', fromCitySlug: 'london', toCitySlug: 'zurich' })
    }), env)
    expect(agencyRes.status).toBe(200)
    expect((await agencyRes.json() as any).priceUsd).toBe(49)

    const csvCheckoutRes = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/checkout/dossier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tier: 'csv_export', dataset: 'us', state: 'CA', minSalary: 160000 })
    }), env)
    expect(csvCheckoutRes.status).toBe(200)
    expect((await csvCheckoutRes.json() as any).priceUsd).toBe(19.9)

    // Guard: 0-row CSV checkout must be rejected BEFORE charging customer $19.90
    const emptyCsvRes = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/checkout/dossier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tier: 'csv_export', dataset: 'us', q: 'nonexistent-company-xyz-99999' })
    }), env)
    expect(emptyCsvRes.status).toBe(400)

    const apiProRes = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/checkout/dossier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tier: 'api_pro', dataset: 'uk', city: 'london' })
    }), env)
    expect(apiProRes.status).toBe(200)
    expect((await apiProRes.json() as any).priceUsd).toBe(29)

    // Unpaid/invalid CSV export blocked cleanly
    const badCsv = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/exports/csv?session_id=invalid'), env)
    expect(badCsv.status).toBe(400)

    const sponsorsRest = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/sponsors?dataset=uk&city=london'), env)
    expect(sponsorsRest.status).toBe(200)
    expect((await sponsorsRest.json() as any).totalMatched).toBeGreaterThan(500)

    // Weekly alert D1 subscription endpoint accepts real email & blocks disposable email
    const subOk = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/alerts/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://citynetpay.com', 'CF-IPCountry': 'US', 'CF-Connecting-IP': '198.51.100.77' },
      body: JSON.stringify({ email: 'candidate@gmail.com', focus: 'uk-sponsors', sourcePage: '/pricing/' })
    }), env)
    expect(subOk.status).toBe(200)
    expect((await subOk.json() as any).subscribed).toBe(true)

    const subSpam = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/alerts/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://citynetpay.com', 'CF-IPCountry': 'US', 'CF-Connecting-IP': '198.51.100.78' },
      body: JSON.stringify({ email: 'spam@mailinator.com', focus: 'all' })
    }), env)
    expect(subSpam.status).toBe(400)

    const badVerify = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/checkout/verify?session_id=invalid'), env)
    expect(badVerify.status).toBe(400)

    const openapiRes = await worker.fetch(new Request('https://api.citynetpay.com/openapi.json'), env)
    expect(openapiRes.status).toBe(200)
    const spec = await openapiRes.json() as any
    expect(spec.openapi).toBe('3.1.0')
    expect(spec.paths['/api/v1/compare']).toBeDefined()
    expect(spec.paths['/api/v1/roles']).toBeDefined()
    expect(spec.paths['/api/v1/companies']).toBeDefined()

    // OpenAPI schema field `grossAnnualLocal` works on POST /api/v1/tax
    const taxRes = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/tax', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ citySlug: 'san-francisco', grossAnnualLocal: 165000 })
    }), env)
    expect(taxRes.status).toBe(200)
    expect((await taxRes.json() as any).tax.netAnnual).toBeGreaterThan(100000)

    // GET /api/v1/roles & GET /api/v1/companies work for ChatGPT Actions
    const roleRest = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/roles?role_slug=software-engineer&level=p50'), env)
    expect(roleRest.status).toBe(200)
    expect((await roleRest.json() as any).rankings.length).toBe(10)

    const compRest = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/companies?q=anthropic&offer_usd=260000'), env)
    expect(compRest.status).toBe(200)
    const compData = await compRest.json() as any
    expect(compData.slug).toBe('anthropic')
    expect(compData.offerGrade.fiveYearGapToP75Usd).toBeGreaterThan(0)
    expect(compData.dossierUrl).toContain('https://citynetpay.com/dossier/')

    const pkRest = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/compare-companies?company_a=google&company_b=nvidia&city_a=san-francisco&city_b=austin'), env)
    expect(pkRest.status).toBe(200)
    const pkData = await pkRest.json() as any
    expect(pkData.sideA.company.slug).toBe('google')
    expect(pkData.sideB.company.slug).toBe('nvidia')
    expect(pkData.dossierUrl).toContain('https://citynetpay.com/dossier/')
  })

  it('Edge anti-fraud shield blocks sanctioned countries, bulletproof ASNs, disposable emails, bad origins, and burst card-testing', async () => {
    _resetRiskBucketsForTest()
    const strictEnv = { ...env, ENFORCE_CHECKOUT_ORIGIN: 'true', BLOCKED_IPS: '203.0.113.99' }
    const payload = JSON.stringify({
      fromCitySlug: 'san-francisco',
      toCitySlug: 'tokyo',
      fromGrossAnnualLocal: 165000,
      toGrossAnnualLocal: 12000000
    })

    // 1. Missing Origin -> 403
    const noOrigin = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/checkout/dossier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-IPCountry': 'US', 'CF-Connecting-IP': '198.51.100.1' },
      body: payload
    }), strictEnv)
    expect(noOrigin.status).toBe(403)

    // 2. High-risk / sanctioned country (NG / RU) -> 403
    const badCountry = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/checkout/dossier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://citynetpay.com', 'CF-IPCountry': 'NG', 'CF-Connecting-IP': '198.51.100.2' },
      body: payload
    }), strictEnv)
    expect(badCountry.status).toBe(403)

    // 3. Explicitly blacklisted IP -> 403
    const badIp = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/checkout/dossier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://citynetpay.com', 'CF-IPCountry': 'US', 'CF-Connecting-IP': '203.0.113.99' },
      body: payload
    }), strictEnv)
    expect(badIp.status).toBe(403)

    // 4. Disposable email -> 400
    const badEmail = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/checkout/dossier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://citynetpay.com', 'CF-IPCountry': 'US', 'CF-Connecting-IP': '198.51.100.3' },
      body: JSON.stringify({ fromCitySlug: 'san-francisco', toCitySlug: 'tokyo', email: 'bot@tempmail.com' })
    }), strictEnv)
    expect(badEmail.status).toBe(400)

    // 5. Burst rate-limit: 5 allowed, 6th blocked with 429
    for (let i = 0; i < 5; i++) {
      const ok = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/checkout/dossier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://citynetpay.com', 'CF-IPCountry': 'US', 'CF-Connecting-IP': '198.51.100.50' },
        body: payload
      }), strictEnv)
      expect(ok.status).toBe(200)
    }
    const sixth = await worker.fetch(new Request('https://api.citynetpay.com/api/v1/checkout/dossier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://citynetpay.com', 'CF-IPCountry': 'US', 'CF-Connecting-IP': '198.51.100.50' },
      body: payload
    }), strictEnv)
    expect(sixth.status).toBe(429)
  })
})
