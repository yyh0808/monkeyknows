#!/usr/bin/env node
/**
 * Push high-priority CityNetPay URLs directly to IndexNow (Bing, ChatGPT Search, DuckDuckGo, Yandex).
 * Requires zero API credentials — authenticated via public/7c8f4a2e9b1d4e6f8a3c5d7e9f1a2b3c.txt.
 */
import { readFileSync } from 'fs'
import { resolve } from 'path'

const HOST = 'citynetpay.com'
const SITE_URL = `https://${HOST}`
const KEY = '7c8f4a2e9b1d4e6f8a3c5d7e9f1a2b3c'
const KEY_LOCATION = `${SITE_URL}/${KEY}.txt`

const cities = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/data/cities.json'), 'utf-8'))
const pairs = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/data/city-pairs.json'), 'utf-8'))
const roles = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/data/role-benchmarks.json'), 'utf-8')).roles || []
const companies = JSON.parse(readFileSync(resolve(process.cwd(), 'shared/data/company-salaries.json'), 'utf-8')).companies || []
const guideSlugs = [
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

const locales = ['en', 'ja', 'de', 'fr', 'es', 'ko', 'zh']
const urlList = []

const pushAllLocales = (path) => {
  const norm = path.endsWith('/') ? path : `${path}/`
  for (const loc of locales) {
    urlList.push(loc === 'en' ? `${SITE_URL}${norm}` : `${SITE_URL}/${loc}${norm}`)
  }
}

pushAllLocales('/')
pushAllLocales('/roles/')
pushAllLocales('/guides/')
pushAllLocales('/methodology/')
pushAllLocales('/about/')
for (const r of roles) pushAllLocales(`/role/${r.slug}/`)
for (const slug of guideSlugs) pushAllLocales(`/guides/${slug}/`)
for (const c of cities) pushAllLocales(`/city/${c.slug}/`)
for (const p of pairs) pushAllLocales(`/compare/${p.from}-vs-${p.to}/`)
urlList.push(`${SITE_URL}/companies/`)
for (const comp of companies) {
  const slug = Array.isArray(comp) ? comp[0] : comp.slug
  if (slug) urlList.push(`${SITE_URL}/company/${slug}/`)
}

console.log(`[indexnow] Submitting ${urlList.length} URLs for ${HOST}...`)

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList
  })
})

const text = await res.text()
console.log(`[indexnow] HTTP ${res.status} ${res.statusText}${text ? ` — ${text}` : ''}`)
if (!res.ok) {
  process.exitCode = 1
}
