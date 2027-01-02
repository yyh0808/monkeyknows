#!/usr/bin/env node
/**
 * Build-time generator for CityNetPay SEO, AdSense & AI Agent static discovery files:
 * - public/sitemap.xml (lightweight Sitemap Index pointing to 7 per-locale sitemaps)
 * - public/sitemap-{en,ja,de,fr,es,ko,zh}.xml (per-language sitemaps with full hreflang & trailing slashes)
 * - public/robots.txt
 * - public/ads.txt (auto-generated whenever NUXT_PUBLIC_GOOGLE_ADSENSE_ID is configured)
 * - public/llms.txt & public/llms-full.txt
 * Zero runtime compute, zero KV cost.
 */
import { readFileSync, writeFileSync, rmSync, existsSync } from 'fs'
import { resolve } from 'path'

const SITE_URL = (process.env.NUXT_PUBLIC_SITE_URL || 'https://citynetpay.com').replace(/\/$/, '')
const API_URL = (process.env.NUXT_PUBLIC_WORKER_API_URL || 'https://api.citynetpay.com').replace(/\/$/, '')
const ADSENSE_ID = (process.env.NUXT_PUBLIC_GOOGLE_ADSENSE_ID || process.env.GOOGLE_ADSENSE_ID || '').trim()
const LOCALES = ['en', 'ja', 'de', 'fr', 'es', 'ko', 'zh']
const GUIDE_SLUGS = [
  'best-cities-for-tech-savings-2026',
  'us-zero-income-tax-states-2026',
  'europe-expat-tax-regimes-2026',
  'uk-100k-tax-trap-and-relocation-2026',
  'moving-to-japan-year-2-resident-tax-2026',
  'singapore-vs-hong-kong-vs-dubai-tax-2026',
  'germany-vs-switzerland-salary-2026',
  'canada-vs-us-tech-salary-2026',
  'australia-vs-uk-vs-singapore-2026',
  'remote-worker-salary-geo-arbitrage-2026'
]

const cities = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/data/cities.json'), 'utf-8'))
const pairs = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/data/city-pairs.json'), 'utf-8'))
const fx = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/data/fx-rates.json'), 'utf-8'))
const rolesDoc = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/data/role-benchmarks.json'), 'utf-8'))
const roles = rolesDoc.roles || []
const companiesDoc = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/data/company-salaries.json'), 'utf-8'))
const companies = companiesDoc.companies || []
const occupationsDoc = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/data/us-occupations.json'), 'utf-8'))
const usOccupations = occupationsDoc.occupations || []
const ukSponsorsDoc = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/data/uk-sponsors.json'), 'utf-8'))
const ukSponsorCities = ukSponsorsDoc.cities || []
const MARQUEE_COMPANY_PAIRS = [
  ['openai-opco', 'anthropic'], ['openai-opco', 'google'], ['anthropic', 'google'],
  ['openai-opco', 'meta-platforms'], ['anthropic', 'meta-platforms'], ['openai-opco', 'nvidia'],
  ['anthropic', 'nvidia'], ['openai-opco', 'databricks'], ['databricks', 'snowflake'],
  ['nvidia', 'databricks'], ['google', 'meta-platforms'], ['google', 'apple'],
  ['google', 'microsoft'], ['google', 'amazon-com-services'], ['google', 'nvidia'],
  ['meta-platforms', 'apple'], ['meta-platforms', 'nvidia'], ['meta-platforms', 'amazon-com-services'],
  ['meta-platforms', 'netflix'], ['apple', 'nvidia'], ['apple', 'microsoft'],
  ['microsoft', 'amazon-com-services'], ['amazon-com-services', 'nvidia'], ['amazon-com-services', 'netflix'],
  ['netflix', 'google'], ['netflix', 'apple'], ['salesforce', 'google'],
  ['tesla', 'nvidia'], ['tiktok', 'meta-platforms'], ['uber-technologies', 'doordash'],
  ['stripe', 'coinbase'], ['stripe', 'block'], ['stripe', 'google'],
  ['stripe', 'databricks'], ['figma', 'stripe'], ['figma', 'airbnb'],
  ['palantir-technologies', 'google'], ['palantir-technologies', 'openai-opco'],
  ['jpmorgan-chase', 'goldman-sachs-and'], ['citadel-securities-americas-services', 'openai-opco']
]
const today = new Date().toISOString().slice(0, 10)

const cityMap = new Map(cities.map(c => [c.slug, c]))

// 1. robots.txt
const robots = `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`
writeFileSync(resolve(process.cwd(), 'public/robots.txt'), robots, 'utf-8')

// 2. Auto-generate ads.txt when AdSense publisher ID is set (e.g. ca-pub-1234567890123456)
const adsTxtPath = resolve(process.cwd(), 'public/ads.txt')
const pubMatch = ADSENSE_ID.match(/(pub-\d+)/)
if (pubMatch) {
  const adsTxt = `google.com, ${pubMatch[1]}, DIRECT, f08c47fec0942fa0\n`
  writeFileSync(adsTxtPath, adsTxt, 'utf-8')
} else if (existsSync(adsTxtPath)) {
  rmSync(adsTxtPath)
}

// 3. Split Sitemap Index (sitemap.xml) + 7 lightweight per-locale sitemaps (sitemap-{loc}.xml)
// Keeps every file ~135KB so Googlebot fetches reliably & gives per-locale GSC index diagnostics.
const withSlash = (p) => (p.endsWith('/') ? p : `${p}/`)
const entriesByLocale = Object.fromEntries(LOCALES.map(loc => [loc, []]))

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
    entriesByLocale[item.loc].push(`  <url>
    <loc>${item.href}</loc>
${alternates}
    <lastmod>${today}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`)
  }
}

addLocalizedUrl('/', '1.0', 'weekly')
addLocalizedUrl('/roles', '0.9', 'weekly')
for (const r of roles) {
  addLocalizedUrl(`/role/${r.slug}`, '0.85', 'monthly')
}
addLocalizedUrl('/guides', '0.85', 'weekly')
for (const slug of GUIDE_SLUGS) {
  addLocalizedUrl(`/guides/${slug}`, '0.85', 'monthly')
}
addLocalizedUrl('/methodology', '0.7', 'monthly')
addLocalizedUrl('/about', '0.6', 'monthly')

for (const p of pairs) {
  addLocalizedUrl(`/compare/${p.from}-vs-${p.to}`, '0.9', 'weekly')
}
for (const c of cities) {
  addLocalizedUrl(`/city/${c.slug}`, '0.8', 'monthly')
}

// Dedicated sitemap-companies.xml for Top 2,500 US DOL H-1B Employers, 40 Offer PK Matchups & 25 US State Occupations
const companyEntries = [
  `  <url>
    <loc>${SITE_URL}/companies/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`,
  `  <url>
    <loc>${SITE_URL}/compare-offers/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>`,
  `  <url>
    <loc>${SITE_URL}/us-salaries/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`,
  `  <url>
    <loc>${SITE_URL}/sponsors/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>`,
  `  <url>
    <loc>${SITE_URL}/pricing/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`,
  `  <url>
    <loc>${SITE_URL}/uk-sponsors/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`,
  `  <url>
    <loc>${SITE_URL}/uk-sponsors/changes/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`
]
for (const uc of ukSponsorCities) {
  if (!uc.slug) continue
  companyEntries.push(`  <url>
    <loc>${SITE_URL}/uk-sponsors/${uc.slug}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>`)
}
for (const [a, b] of MARQUEE_COMPANY_PAIRS) {
  companyEntries.push(`  <url>
    <loc>${SITE_URL}/company-vs/${a}-vs-${b}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.85</priority>
  </url>`)
}
for (const occ of usOccupations) {
  if (!occ.slug) continue
  companyEntries.push(`  <url>
    <loc>${SITE_URL}/us-salaries/${occ.slug}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.85</priority>
  </url>`)
}
for (const comp of companies) {
  const slug = Array.isArray(comp) ? comp[0] : comp.slug
  if (!slug) continue
  companyEntries.push(`  <url>
    <loc>${SITE_URL}/company/${slug}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`)
}
const companySitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${companyEntries.join('\n')}
</urlset>
`
writeFileSync(resolve(process.cwd(), 'public/sitemap-companies.xml'), companySitemap, 'utf-8')

let totalUrls = 0
for (const loc of LOCALES) {
  const list = entriesByLocale[loc]
  totalUrls += list.length
  const localeSitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${list.join('\n')}
</urlset>
`
  writeFileSync(resolve(process.cwd(), `public/sitemap-${loc}.xml`), localeSitemap, 'utf-8')
}

const sitemapIndex = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${LOCALES.map(loc => `  <sitemap>
    <loc>${SITE_URL}/sitemap-${loc}.xml</loc>
    <lastmod>${today}</lastmod>
  </sitemap>`).join('\n')}
  <sitemap>
    <loc>${SITE_URL}/sitemap-companies.xml</loc>
    <lastmod>${today}</lastmod>
  </sitemap>
</sitemapindex>
`
writeFileSync(resolve(process.cwd(), 'public/sitemap.xml'), sitemapIndex, 'utf-8')
totalUrls += companyEntries.length

// 4. llms.txt
const llmsTxt = `# CityNetPay

> Deterministic after-tax salary, mandatory social security, dual-city relocation purchasing power (30 global cities, 25 tax jurisdictions, 7 languages), 20 global job role benchmarks, and Top ${companies.length.toLocaleString('en-US')} US DOL H-1B/PERM employer salary bands with instant offer grading (2026 official tax tables & FY2024–FY2026 DOL data).

## Key Capabilities
- Exact progressive income tax, state/municipal taxes, and social security caps (US 7 states incl. CA/NYC/TX/FL/WA/MA/IL, Canada ON/BC, UK £100k taper, Germany §32a, France IR+CSG, Ireland IT+USC+PRSI, Netherlands 30% ruling, Portugal IFICI 20%, Spain Beckham Law, Switzerland Zurich, UAE 0% tax, Singapore IRAS, Japan NTA incl. 10% resident tax lag, Korea NTS, Australia ATO, China STA, Hong Kong IRD 15% cap).
- Official open cost-of-living baselines (World Bank ICP, OECD, Eurostat, US BEA) paired with live rent overrides.
- Binary-search break-even equivalent gross salary calculation between any two supported cities.
- 20 global tech & finance job roles benchmarked across all 30 cities (P25 / P50 / P75 / P90 = 600 role-city data points).
- Top ${companies.length.toLocaleString('en-US')} US DOL OFLC FY2024–FY2026 H-1B & PERM employers (aggregated from 150,001 official employer filings) with 8-US-hub after-tax net savings comparison and interactive Offer Grader.

## AI Agent & API Endpoints
- Remote MCP Server (Streamable HTTP JSON-RPC 2.0): ${API_URL}/mcp
- MCP Discovery Manifest: ${SITE_URL}/.well-known/mcp.json
- OpenAPI 3.1 Spec (ChatGPT Actions): ${API_URL}/openapi.json
- MCP Tools (8): \`list_supported_cities\`, \`calculate_after_tax_salary\`, \`compare_city_offers\`, \`find_equivalent_salary\`, \`get_role_salary_benchmark\`, \`get_company_h1b_salary\`, \`compare_company_offers\`, \`search_visa_sponsors\`
- REST API Catalog: GET ${API_URL}/api/v1/cities
- REST Tax Endpoint: POST ${API_URL}/api/v1/tax
- REST Compare Endpoint: POST ${API_URL}/api/v1/compare
- REST Role Benchmarks: GET ${API_URL}/api/v1/roles?role_slug=software-engineer&level=p50
- REST US H-1B Employer & Offer Grader: GET ${API_URL}/api/v1/companies?q=anthropic&offer_usd=260000
- REST Head-to-Head Company Offer PK: GET ${API_URL}/api/v1/compare-companies?company_a=openai&company_b=anthropic
- REST US & UK Visa Sponsor Search: GET ${API_URL}/api/v1/sponsors?dataset=uk&city=london
- Full Reference Index: ${SITE_URL}/llms-full.txt

## Web Pages (${totalUrls.toLocaleString('en-US')} Indexed URLs across 7 Languages: en, ja, de, fr, es, ko, zh)
- Home & Interactive Comparator: ${SITE_URL}/
- US H-1B & UK Visa Sponsor Database + CSV Export: ${SITE_URL}/sponsors/
- UK Skilled Worker Sponsors (126,737 GOV.UK Records): ${SITE_URL}/uk-sponsors/
- Head-to-Head Tech Offer PK Arena: ${SITE_URL}/compare-offers/
- Top 5,000 US H-1B Employers Directory: ${SITE_URL}/companies/
- 2026 US Salaries by State (25 DOL Occupations): ${SITE_URL}/us-salaries/
- 20 Global Job Role Benchmarks: ${SITE_URL}/roles/
- 2026 Relocation & Tax Guides: ${SITE_URL}/guides/
- Printable Counter-Offer & Relocation PDF Dossier: ${SITE_URL}/dossier/
- Methodology & Official Sources: ${SITE_URL}/methodology/
- Featured Employer Pages: ${SITE_URL}/company/openai-opco/ · ${SITE_URL}/company/anthropic/ · ${SITE_URL}/company/nvidia/ · ${SITE_URL}/company/google/ · ${SITE_URL}/company/stripe/
- Example Comparisons: ${SITE_URL}/compare/san-francisco-vs-tokyo/ · ${SITE_URL}/compare/london-vs-dubai/ · ${SITE_URL}/compare/new-york-vs-miami/ · ${SITE_URL}/compare/paris-vs-zurich/
`
writeFileSync(resolve(process.cwd(), 'public/llms.txt'), llmsTxt, 'utf-8')

// 5. llms-full.txt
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

console.log(`[generate-static-meta] Generated robots.txt, sitemap.xml index + ${LOCALES.length} locale sitemaps (${totalUrls} URLs total), llms.txt, llms-full.txt${pubMatch ? ', ads.txt' : ''}`)
