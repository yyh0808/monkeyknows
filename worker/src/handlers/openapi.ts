/**
 * OpenAPI 3.1 Specification for CityNetPay REST API (ChatGPT Actions, LangChain, Cursor, Developer Integrations)
 */
import type { Env } from '../types'

export function handleOpenApiSpec(_request: Request, env: Env): Response {
  const apiUrl = 'https://api.citynetpay.com'
  const siteUrl = (env.SITE_URL || 'https://citynetpay.com').replace(/\/$/, '')

  const spec = {
    openapi: '3.1.0',
    info: {
      title: 'CityNetPay Global Salary, US H-1B & UK Visa Sponsor Intelligence API',
      version: '2.3.0',
      description:
        'Deterministic 2026 income tax, social security caps, dual-city relocation purchasing power across 30 global cities and 25 tax jurisdictions, 20 global job role salary benchmarks (600 city-role points), and Top 2,500 US DOL FY2024–FY2026 H-1B/PERM employers with instant offer grading.',
      contact: {
        name: 'CityNetPay',
        url: siteUrl,
        email: env.CONTACT_EMAIL || 'contact@citynetpay.com'
      }
    },
    servers: [{ url: apiUrl, description: 'Production Edge API (Cloudflare Workers)' }],
    paths: {
      '/api/v1/cities': {
        get: {
          operationId: 'listSupportedCities',
          summary: 'List all 30 supported global cities with currency and cost-of-living index',
          parameters: [
            {
              name: 'region',
              in: 'query',
              required: false,
              schema: { type: 'string', enum: ['north-america', 'europe', 'middle-east', 'apac'] }
            }
          ],
          responses: { '200': { description: 'JSON list of cities and FX metadata' } }
        }
      },
      '/api/v1/tax': {
        post: {
          operationId: 'calculateAfterTaxSalary',
          summary: 'Calculate deterministic 2026 net take-home pay, taxes, and social security for a city',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['citySlug', 'grossAnnualLocal'],
                  properties: {
                    citySlug: { type: 'string', example: 'san-francisco' },
                    grossAnnualLocal: { type: 'number', example: 165000 },
                    filingStatus: { type: 'string', enum: ['single', 'married'], default: 'single' },
                    expatTaxRegime: { type: 'boolean', default: false }
                  }
                }
              }
            }
          },
          responses: { '200': { description: 'Exact tax breakdown and warnings' } }
        }
      },
      '/api/v1/compare': {
        post: {
          operationId: 'compareCityOffers',
          summary: 'Compare two cities on after-tax salary, rent/living costs, monthly & 5-year USD savings, and equivalent break-even salary',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['fromCitySlug', 'toCitySlug', 'fromGrossAnnualLocal'],
                  properties: {
                    fromCitySlug: { type: 'string', example: 'san-francisco' },
                    toCitySlug: { type: 'string', example: 'tokyo' },
                    fromGrossAnnualLocal: { type: 'number', example: 165000 },
                    toGrossAnnualLocal: { type: 'number', example: 12000000 },
                    household: { type: 'string', enum: ['single', 'couple', 'family'], default: 'single' },
                    housing: { type: 'string', enum: ['1br-center', '1br-suburb', '3br-family'], default: '1br-center' }
                  }
                }
              }
            }
          },
          responses: { '200': { description: 'Deterministic dual-city comparison, visualUrl, and dossierUrl' } }
        }
      },
      '/api/v1/roles': {
        get: {
          operationId: 'getRoleSalaryBenchmark',
          summary: 'Rank 30 global cities by after-tax net savings for 20 tech & finance job roles (P25–P90)',
          parameters: [
            {
              name: 'role_slug',
              in: 'query',
              required: false,
              description: 'Role slug such as software-engineer, ai-ml-engineer, product-manager, data-scientist (omit to list all 20 roles)',
              schema: { type: 'string' }
            },
            {
              name: 'level',
              in: 'query',
              required: false,
              schema: { type: 'string', enum: ['p25', 'p50', 'p75', 'p90'], default: 'p50' }
            },
            {
              name: 'city_slug',
              in: 'query',
              required: false,
              schema: { type: 'string' }
            }
          ],
          responses: { '200': { description: 'Ranked after-tax salary benchmarks by city' } }
        }
      },
      '/api/v1/companies': {
        get: {
          operationId: 'getCompanyH1bSalary',
          summary: 'Look up official US DOL FY2024–FY2026 H-1B/PERM base salary bands across Top 2,500 US employers, grade a candidate offer, and compare 8 US office hubs after tax',
          parameters: [
            {
              name: 'q',
              in: 'query',
              required: false,
              description: 'Company slug or name keyword (e.g. openai, anthropic, stripe, databricks, google, nvidia, meta, apple; omit to list Top 25 employers)',
              schema: { type: 'string' }
            },
            {
              name: 'band',
              in: 'query',
              required: false,
              schema: { type: 'string', enum: ['p25', 'median', 'p75'], default: 'median' }
            },
            {
              name: 'offer_usd',
              in: 'query',
              required: false,
              description: 'Optional annual base salary offer in USD to grade against official DOL P25/Median/P75 bands',
              schema: { type: 'number' }
            }
          ],
          responses: { '200': { description: 'Employer H-1B salary bands, offerGrade, 8-US-hub after-tax matrix, visualUrl, and dossierUrl' } }
        }
      },
      '/api/v1/compare-companies': {
        get: {
          operationId: 'compareCompanyOffers',
          summary: 'Compare two US employer offers head-to-head across Top 2,500 DOL H-1B employers with 2026 taxes, 5-year wealth gap, DOL leverage, and Negotiation PDF Dossier link',
          parameters: [
            { name: 'company_a', in: 'query', required: true, schema: { type: 'string' }, description: 'First employer slug or name (e.g. openai, google)' },
            { name: 'company_b', in: 'query', required: true, schema: { type: 'string' }, description: 'Second employer slug or name (e.g. anthropic, nvidia)' },
            { name: 'city_a', in: 'query', required: false, schema: { type: 'string' } },
            { name: 'city_b', in: 'query', required: false, schema: { type: 'string' } },
            { name: 'offer_a', in: 'query', required: false, schema: { type: 'number' } },
            { name: 'offer_b', in: 'query', required: false, schema: { type: 'number' } },
            { name: 'equity_a', in: 'query', required: false, schema: { type: 'number' } },
            { name: 'equity_b', in: 'query', required: false, schema: { type: 'number' } }
          ],
          responses: { '200': { description: 'Head-to-head after-tax company offer comparison with visualUrl and dossierUrl' } }
        }
      },
      '/api/v1/sponsors': {
        get: {
          operationId: 'searchVisaSponsors',
          summary: 'Search & filter Top 5,000 US H-1B/PERM employers or 3,410 UK A-rated Skilled Worker sponsors by state/city, salary, PERM history & Sponsor Score',
          parameters: [
            { name: 'dataset', in: 'query', required: false, schema: { type: 'string', enum: ['us', 'uk'], default: 'us' } },
            { name: 'state', in: 'query', required: false, schema: { type: 'string' } },
            { name: 'city', in: 'query', required: false, schema: { type: 'string' } },
            { name: 'min_salary', in: 'query', required: false, schema: { type: 'number' } },
            { name: 'perm_only', in: 'query', required: false, schema: { type: 'string', enum: ['0', '1'] } },
            { name: 'min_score', in: 'query', required: false, schema: { type: 'number' } },
            { name: 'q', in: 'query', required: false, schema: { type: 'string' } }
          ],
          responses: { '200': { description: 'Filtered sponsor preview, total count, and full CSV export URL' } }
        }
      }
    }
  }

  return Response.json(spec, {
    headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' }
  })
}
