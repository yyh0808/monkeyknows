#!/usr/bin/env node
/**
 * Build-time generator for CityNetPay SEO & AI Agent static discovery files:
 * - public/sitemap.xml (7 high-RPM languages with full hreflang alternates & trailing slashes)
 * - public/robots.txt
 * - public/llms.txt
 * - public/llms-full.txt
 * Zero runtime compute, zero KV cost.
 */
import { readFileSync, writeFileSync } from 'fs'
import { resolve } from 'path'

const SITE_URL = (process.env.NUXT_PUBLIC_SITE_URL || 'https://citynetpay.com').replace(/\/$/, '')
const API_URL = (process.env.NUXT_PUBLIC_WORKER_API_URL || 'https://api.citynetpay.com').replace(/\/$/, '')
const LOCALES = ['en', 'ja', 'de', 'fr', 'es', 'ko', 'zh']

const cities = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/data/cities.json'), 'utf-8'))
const pairs = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/data/city-pairs.json'), 'utf-8'))
const fx = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/data/fx-rates.json'), 'utf-8'))
const today = new Date().toISOString().slice(0, 10)

const cityMap = new Map(cities.map(c => [c.slug, c]))

// 1. robots.txt
const robots = `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`
writeFileSync(resolve(process.cwd(), 'public/robots.txt'), robots, 'utf-8')

// 2. sitemap.xml (7 high-RPM locales with trailing slashes matching Cloudflare Pages)
const withSlash = (p) => (p.endsWith('/') ? p : `${p}/`)
const urlEntries = []

const addLocalizedUrl = (path, priority, changefreq) => {
  const norm = withSlash(path)
  const urlsByLocale = LOCALES.map(loc => ({
    loc,
    href: loc === 'en' ? `${SITE_URL}${norm}` : `${SITE_URL}/${loc}${norm}`
  }))
  const alternates = [
    ...urlsByLocale.map(u => `    <xhtml:link rel="alternate" hreflang="${u.loc}" href="${u.href}" />`),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${urlsByLocale[0].href}" />`
  ].join('\n')

  for (const item of urlsByLocale) {
    urlEntries.push(`  <url>
    <loc>${item.href}</loc>
${alternates}
    <lastmod>${today}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`)
  }
}

addLocalizedUrl('/', '1.0', 'weekly')
addLocalizedUrl('/methodology', '0.7', 'monthly')
addLocalizedUrl('/about', '0.6', 'monthly')

for (const p of pairs) {
  addLocalizedUrl(`/compare/${p.from}-vs-${p.to}`, '0.9', 'weekly')
}
for (const c of cities) {
  addLocalizedUrl(`/city/${c.slug}`, '0.8', 'monthly')
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlEntries.join('\n')}
</urlset>
`
writeFileSync(resolve(process.cwd(), 'public/sitemap.xml'), sitemap, 'utf-8')

// 3. llms.txt
const llmsTxt = `# CityNetPay

> Deterministic after-tax salary, mandatory social security, and relocation purchasing power comparison across ${cities.length} global cities and 25 tax jurisdictions in 7 languages (2026 official tax tables).

## Key Capabilities
- Exact progressive income tax, state/municipal taxes, and social security caps (US 7 states incl. CA/NYC/TX/FL/WA/MA/IL, Canada ON/BC, UK £100k taper, Germany §32a, France IR+CSG, Ireland IT+USC+PRSI, Netherlands 30% ruling, Portugal IFICI 20%, Spain Beckham Law, Switzerland Zurich, UAE 0% tax, Singapore IRAS, Japan NTA incl. 10% resident tax lag, Korea NTS, Australia ATO, China STA, Hong Kong IRD 15% cap).
- Official open cost-of-living baselines (World Bank ICP, OECD, Eurostat, US BEA) paired with live rent overrides.
- Binary-search break-even equivalent gross salary calculation between any two supported cities.

## AI Agent & API Endpoints
- Remote MCP Server (Streamable HTTP JSON-RPC 2.0): ${API_URL}/mcp
- MCP Tools: \`list_supported_cities\`, \`calculate_after_tax_salary\`, \`compare_city_offers\`, \`find_equivalent_salary\`
- REST API Catalog: GET ${API_URL}/api/v1/cities
- REST Tax Endpoint: POST ${API_URL}/api/v1/tax
- REST Compare Endpoint: POST ${API_URL}/api/v1/compare
- Full Reference Index: ${SITE_URL}/llms-full.txt

## Web Pages (7 Languages: en, ja, de, fr, es, ko, zh)
- Home & Interactive Comparator: ${SITE_URL}/
- Methodology & Official Sources: ${SITE_URL}/methodology/
- Example Comparison: ${SITE_URL}/compare/san-francisco-vs-tokyo/
- Example Comparison: ${SITE_URL}/compare/london-vs-dubai/
- Example Comparison: ${SITE_URL}/compare/new-york-vs-miami/
- Example Comparison: ${SITE_URL}/compare/paris-vs-zurich/
`
writeFileSync(resolve(process.cwd(), 'public/llms.txt'), llmsTxt, 'utf-8')

// 4. llms-full.txt
const cityLines = cities.map(
  c => `- \`${c.slug}\` (${c.nameEn} / ${c.nameZh}, ${c.countryCode}): currency=${c.currency}, jurisdiction=${c.jurisdictionId}, colIndexVsNyc=${c.colIndexVsNyc}, defaultSalary=${c.defaultReferenceSalaryLocal}, url=${SITE_URL}/city/${c.slug}/`
).join('\n')

const pairLines = pairs.map(p => {
  const f = cityMap.get(p.from)
  const t = cityMap.get(p.to)
  return `- ${f?.nameEn} vs ${t?.nameEn}: ${SITE_URL}/compare/${p.from}-vs-${p.to}/`
}).join('\n')

const llmsFull = `${llmsTxt}
## FX Snapshot
- Base: ${fx.base}
- Updated: ${fx.updatedAt}
- Source: ${fx.source}

## All ${cities.length} Supported Cities
${cityLines}

## ${pairs.length} Featured Relocation Comparison Pages
${pairLines}
`
writeFileSync(resolve(process.cwd(), 'public/llms-full.txt'), llmsFull, 'utf-8')

console.log(`[generate-static-meta] Generated robots.txt, sitemap.xml (${urlEntries.length} URLs across ${LOCALES.length} locales), llms.txt, llms-full.txt`)
