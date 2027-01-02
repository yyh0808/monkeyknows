#!/usr/bin/env node
/**
 * Push all CityNetPay sitemap URLs directly to IndexNow (Bing, ChatGPT Search, DuckDuckGo, Yandex).
 * Reads directly from generated public/sitemap-*.xml so it never drifts from the live sitemaps.
 * Requires zero API credentials — authenticated via public/7c8f4a2e9b1d4e6f8a3c5d7e9f1a2b3c.txt.
 */
import { readdirSync, readFileSync } from 'fs'
import { resolve } from 'path'

const HOST = 'citynetpay.com'
const SITE_URL = `https://${HOST}`
const KEY = '7c8f4a2e9b1d4e6f8a3c5d7e9f1a2b3c'
const KEY_LOCATION = `${SITE_URL}/${KEY}.txt`

const pubDir = resolve(process.cwd(), 'public')
const sitemapFiles = readdirSync(pubDir).filter(f => /^sitemap-.+\.xml$/.test(f)).sort()
const urlSet = new Set()

for (const file of sitemapFiles) {
  const xml = readFileSync(resolve(pubDir, file), 'utf-8')
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    if (m[1]) urlSet.add(m[1].trim())
  }
}

const urlList = [...urlSet]
console.log(`[indexnow] Submitting ${urlList.length} URLs from ${sitemapFiles.length} sitemaps for ${HOST}...`)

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
