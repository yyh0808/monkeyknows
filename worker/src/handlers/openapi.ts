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
      title: 'CityNetPay Global After-Tax Salary & Relocation Purchasing Power API',
      version: '2.0.0',
      description: 'Deterministic 2026 income tax, social security caps, and dual-city relocation purchasing power engine covering 30 global cities and 25 tax jurisdictions.',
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
          responses: { '200': { description: 'Deterministic dual-city comparison and interactive visualUrl' } }
        }
      }
    }
  }

  return Response.json(spec, {
    headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' }
  })
}
