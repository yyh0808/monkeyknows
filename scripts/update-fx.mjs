#!/usr/bin/env node
/**
 * Refreshes shared/data/fx-rates.json from Frankfurter (ECB) free open FX API.
 * Zero API key, zero KV cost. Run before builds or via scheduled GitHub Action.
 */
import { readFileSync, writeFileSync } from 'fs'
import { resolve } from 'path'

const FX_PATH = resolve(process.cwd(), 'shared/data/fx-rates.json')
const CURRENCIES = ['CAD', 'GBP', 'EUR', 'CHF', 'SGD', 'JPY', 'KRW', 'AUD', 'CNY', 'HKD']

async function main() {
  const existing = JSON.parse(readFileSync(FX_PATH, 'utf-8'))
  const url = `https://api.frankfurter.dev/v1/latest?base=USD&symbols=${CURRENCIES.join(',')}`
  console.log(`[update-fx] Fetching ${url}`)

  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`FX API HTTP ${res.status}`)
  }
  const data = await res.json()
  const updated = {
    base: 'USD',
    updatedAt: data.date || new Date().toISOString().slice(0, 10),
    source: 'ECB / Frankfurter Open FX Reference Rates',
    rates: {
      ...existing.rates,
      USD: 1,
      AED: 3.6725, // Officially pegged to USD
      ...data.rates
    }
  }

  writeFileSync(FX_PATH, JSON.stringify(updated, null, 2) + '\n', 'utf-8')
  console.log(`[update-fx] Updated ${FX_PATH} (${updated.updatedAt})`)
}

main().catch((err) => {
  console.error('[update-fx] Failed:', err.message)
  process.exit(1)
})
