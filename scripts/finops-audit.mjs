#!/usr/bin/env node
/**
 * CityNetPay Local FinOps & Unit-Economics Accounting Ledger (SQLite via Node 24 built-in node:sqlite).
 * Zero external npm packages, zero cloud cost. Stored outside git at:
 *   /Volumes/13EjectionPlug/code/dev-wiki-website/docs/finops/ledger.sqlite
 *
 * Usage:
 *   node scripts/finops-audit.mjs                          # Run live cloud-cost check & print P&L / ROI report
 *   node scripts/finops-audit.mjs add-revenue <channel> <grossUsd> <feeUsd> <units> "<memo>"
 *   node scripts/finops-audit.mjs add-cost <category> <vendor> <amountUsd> <isMonthly:0|1> "<memo>"
 *   node scripts/finops-audit.mjs log-traffic <gscIndexed> <gscClicks> <gscImpr> <gaUsers> <backlinks> "<memo>"
 */
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, existsSync, readFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'

const DB_PATH = resolve(process.cwd(), '../docs/finops/ledger.sqlite')
mkdirSync(dirname(DB_PATH), { recursive: true })

const db = new DatabaseSync(DB_PATH)

db.exec(`
  CREATE TABLE IF NOT EXISTS cost_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recorded_at TEXT NOT NULL,
    category TEXT NOT NULL,
    vendor TEXT NOT NULL,
    amount_usd REAL NOT NULL,
    recurring_monthly INTEGER NOT NULL DEFAULT 0,
    memo TEXT
  );

  CREATE TABLE IF NOT EXISTS revenue_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recorded_at TEXT NOT NULL,
    channel TEXT NOT NULL,
    gross_usd REAL NOT NULL,
    fee_usd REAL NOT NULL DEFAULT 0,
    net_usd REAL NOT NULL,
    units INTEGER NOT NULL DEFAULT 1,
    memo TEXT
  );

  CREATE TABLE IF NOT EXISTS infra_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    checked_at TEXT NOT NULL,
    kv_namespaces INTEGER NOT NULL,
    worker_kv_usage TEXT NOT NULL,
    stripe_configured INTEGER NOT NULL,
    sitemap_urls INTEGER NOT NULL,
    est_monthly_cloud_usd REAL NOT NULL,
    est_monthly_domain_usd REAL NOT NULL,
    risk_status TEXT NOT NULL,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS traffic_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recorded_at TEXT NOT NULL,
    gsc_indexed INTEGER NOT NULL DEFAULT 0,
    gsc_clicks_28d INTEGER NOT NULL DEFAULT 0,
    gsc_impressions_28d INTEGER NOT NULL DEFAULT 0,
    ga4_users_28d INTEGER NOT NULL DEFAULT 0,
    backlinks_queued INTEGER NOT NULL DEFAULT 0,
    notes TEXT
  );
`)

// Seed baseline known fixed cost once (citynetpay.com .com registration ~$10.44/yr at Cloudflare Registrar)
const existingCosts = db.prepare('SELECT COUNT(*) AS cnt FROM cost_entries').get()
if (Number(existingCosts.cnt) === 0) {
  db.prepare(`
    INSERT INTO cost_entries (recorded_at, category, vendor, amount_usd, recurring_monthly, memo)
    VALUES (?, 'domain', 'Cloudflare Registrar', 10.44, 0, 'citynetpay.com 1-year .com registration (~$0.87/mo amortized)')
  `).run(new Date().toISOString())
}

const [, , cmd, ...args] = process.argv

if (cmd === 'add-revenue') {
  const [channel, grossRaw, feeRaw, unitsRaw, ...memoParts] = args
  const gross = Number(grossRaw)
  const fee = Number(feeRaw || 0)
  const units = Number(unitsRaw || 1)
  if (!channel || !Number.isFinite(gross)) {
    console.error('Usage: add-revenue <stripe|adsense|affiliate_wise|affiliate_safetywing|affiliate_airalo|b2b> <grossUsd> <feeUsd> <units> "<memo>"')
    process.exit(1)
  }
  const net = Number((gross - fee).toFixed(2))
  db.prepare(`
    INSERT INTO revenue_entries (recorded_at, channel, gross_usd, fee_usd, net_usd, units, memo)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(new Date().toISOString(), channel, gross, fee, net, units, memoParts.join(' ') || '')
  console.log(`[finops] Logged revenue: ${channel} gross=$${gross.toFixed(2)} fee=$${fee.toFixed(2)} net=$${net.toFixed(2)}`)
} else if (cmd === 'add-cost') {
  const [category, vendor, amtRaw, recRaw, ...memoParts] = args
  const amt = Number(amtRaw)
  const rec = Number(recRaw || 0) ? 1 : 0
  if (!category || !vendor || !Number.isFinite(amt)) {
    console.error('Usage: add-cost <category> <vendor> <amountUsd> <isMonthly:0|1> "<memo>"')
    process.exit(1)
  }
  db.prepare(`
    INSERT INTO cost_entries (recorded_at, category, vendor, amount_usd, recurring_monthly, memo)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(new Date().toISOString(), category, vendor, amt, rec, memoParts.join(' ') || '')
  console.log(`[finops] Logged cost: ${category}/${vendor} $${amt.toFixed(2)} (monthly=${rec})`)
} else if (cmd === 'log-traffic') {
  const [gscIdx, gscClk, gscImp, gaUsers, backlinks, ...memoParts] = args
  db.prepare(`
    INSERT INTO traffic_snapshots (recorded_at, gsc_indexed, gsc_clicks_28d, gsc_impressions_28d, ga4_users_28d, backlinks_queued, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    new Date().toISOString(),
    Number(gscIdx || 0),
    Number(gscClk || 0),
    Number(gscImp || 0),
    Number(gaUsers || 0),
    Number(backlinks || 0),
    memoParts.join(' ') || ''
  )
  console.log('[finops] Logged traffic snapshot.')
}

// Run live cloud & KV cost audit
async function runLiveAudit() {
  let workerKvUsage = 'unknown'
  let stripeConfigured = 0
  try {
    const res = await fetch('https://api.citynetpay.com/health')
    if (res.ok) {
      const data = await res.json()
      workerKvUsage = String(data.kvUsage || 'unknown')
      stripeConfigured = data.stripeConfigured ? 1 : 0
    }
  } catch {
    workerKvUsage = 'unreachable'
  }

  // Verify CityNetPay-specific Cloudflare KV bindings (must be 0 for $0.00 incremental KV burn!)
  let kvNamespaces = 0
  let accountTotalKv = -1
  try {
    const wranglerToml = readFileSync(resolve(process.cwd(), 'worker/wrangler.toml'), 'utf-8')
    const boundMatches = wranglerToml.match(/^\s*\[\[kv_namespaces\]\]/gm)
    const boundKvCount = boundMatches ? boundMatches.length : 0

    const wranglerBin = resolve(process.cwd(), 'worker/node_modules/.bin/wrangler')
    if (existsSync(wranglerBin)) {
      const out = execSync(`${wranglerBin} kv namespace list`, {
        cwd: resolve(process.cwd(), 'worker'),
        env: { ...process.env, CI: 'true' },
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 15000
      }).toString()
      const parsed = JSON.parse(out)
      if (Array.isArray(parsed)) {
        accountTotalKv = parsed.length
        const projectKv = parsed.filter(ns =>
          /citynetpay|dev[-_]?wiki|monkeyknows/i.test(String(ns.title || ''))
        )
        kvNamespaces = Math.max(boundKvCount, projectKv.length)
      }
    } else {
      kvNamespaces = boundKvCount
    }
  } catch {
    kvNamespaces = -1
  }

  // Count sitemap URLs across all 7 locales + sitemap-companies.xml
  let sitemapUrls = 0
  const sitemapFiles = ['en', 'ja', 'de', 'fr', 'es', 'ko', 'zh', 'companies']
  for (const name of sitemapFiles) {
    const p = resolve(process.cwd(), `public/sitemap-${name}.xml`)
    if (existsSync(p)) {
      const matches = readFileSync(p, 'utf-8').match(/<loc>/g)
      sitemapUrls += matches ? matches.length : 0
    }
  }

  // Cloudflare Free Tier covers:
  // - Pages static assets: UNLIMITED bandwidth & requests ($0)
  // - Workers: 100,000 requests/day ($0)
  // - KV: 0 project bindings -> $0.00 incremental KV burn
  const estMonthlyCloudUsd = kvNamespaces > 0 ? 5.0 : 0.0
  const estMonthlyDomainUsd = 0.87 // $10.44/yr amortized
  const riskStatus = (kvNamespaces === 0 && workerKvUsage === 'zero')
    ? `GREEN (0 CityNetPay KV, $0.00/mo Cloud Burn; account other-project KV=${accountTotalKv})`
    : kvNamespaces > 0
      ? `ALARM (${kvNamespaces} CityNetPay KV namespaces detected — verify billing!)`
      : `CHECK (workerKvUsage=${workerKvUsage}, kvCheck=${kvNamespaces})`

  db.prepare(`
    INSERT INTO infra_snapshots (
      checked_at, kv_namespaces, worker_kv_usage, stripe_configured,
      sitemap_urls, est_monthly_cloud_usd, est_monthly_domain_usd, risk_status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    new Date().toISOString(),
    kvNamespaces,
    workerKvUsage,
    stripeConfigured,
    sitemapUrls,
    estMonthlyCloudUsd,
    estMonthlyDomainUsd,
    riskStatus,
    'Automated live audit'
  )

  // Compute cumulative P&L and Unit Economics
  const costTotals = db.prepare(`
    SELECT
      COALESCE(SUM(amount_usd), 0) AS total_spent,
      COALESCE(SUM(CASE WHEN recurring_monthly = 1 THEN amount_usd ELSE 0 END), 0) AS monthly_recurring
    FROM cost_entries
  `).get()

  const revTotals = db.prepare(`
    SELECT
      COALESCE(SUM(gross_usd), 0) AS total_gross,
      COALESCE(SUM(fee_usd), 0) AS total_fees,
      COALESCE(SUM(net_usd), 0) AS total_net,
      COALESCE(SUM(units), 0) AS total_units
    FROM revenue_entries
  `).get()

  const revByChannel = db.prepare(`
    SELECT channel, SUM(units) AS units, ROUND(SUM(gross_usd), 2) AS gross, ROUND(SUM(net_usd), 2) AS net
    FROM revenue_entries GROUP BY channel
  `).all()

  const latestTraffic = db.prepare(`
    SELECT * FROM traffic_snapshots ORDER BY id DESC LIMIT 1
  `).get()

  const monthlyBurn = Number((estMonthlyCloudUsd + estMonthlyDomainUsd + Number(costTotals.monthly_recurring)).toFixed(2))
  const netProfit = Number((Number(revTotals.total_net) - Number(costTotals.total_spent)).toFixed(2))
  const dossierNetPerSale = 9.90 - (9.90 * 0.029 + 0.30) // $9.31 net after Stripe 2.9% + $0.30
  const breakEvenSalesToCoverYear1 = Math.ceil(Number(costTotals.total_spent) / dossierNetPerSale)
  const breakEvenPageviewsAt15Rpm = Math.ceil((monthlyBurn / 15) * 1000)

  console.log('\n============================================================')
  console.log('  CITYNETPAY FINOPS & UNIT-ECONOMICS LEDGER (LOCAL SQLITE)')
  console.log('============================================================')
  console.log(`DB File:               ${DB_PATH}`)
  console.log(`Infra Status:          ${riskStatus}`)
  console.log(`Live KV Namespaces:    ${kvNamespaces === -1 ? 'not checked' : kvNamespaces} (Worker reports: ${workerKvUsage})`)
  console.log(`Stripe Live Billing:   ${stripeConfigured ? 'ENABLED ($9.90 Dossier)' : 'DISABLED'}`)
  console.log(`Indexed Sitemap URLs:  ${sitemapUrls}`)
  console.log('------------------------------------------------------------')
  console.log(`Monthly Cloud Burn:    $${estMonthlyCloudUsd.toFixed(2)} / mo (CF Pages Static + Workers Free)`)
  console.log(`Monthly Domain Burn:   $${estMonthlyDomainUsd.toFixed(2)} / mo ($10.44/yr amortized)`)
  console.log(`Total Monthly Burn:    $${monthlyBurn.toFixed(2)} / mo`)
  console.log(`Cumulative Cost Spent: $${Number(costTotals.total_spent).toFixed(2)}`)
  console.log(`Cumulative Net Rev:    $${Number(revTotals.total_net).toFixed(2)} (Gross $${Number(revTotals.total_gross).toFixed(2)}, Fees $${Number(revTotals.total_fees).toFixed(2)})`)
  console.log(`Cumulative Net P&L:    ${netProfit >= 0 ? '+' : ''}$${netProfit.toFixed(2)}`)
  console.log('------------------------------------------------------------')
  console.log(`Break-Even (Stripe):   ${breakEvenSalesToCoverYear1} PDF Dossier sales ($9.31 net/ea) recovers 100% of Year-1 cost!`)
  console.log(`Break-Even (AdSense):  ~${breakEvenPageviewsAt15Rpm} pageviews/mo at $15 RPM covers monthly burn.`)
  console.log(`Break-Even (Affiliate): 1 single Wise/SafetyWing conversion ($15–$50) covers >12 months of burn.`)
  if (revByChannel.length > 0) {
    console.log('------------------------------------------------------------')
    console.log('Revenue By Channel:')
    for (const row of revByChannel) {
      console.log(`  - ${row.channel}: ${row.units} units | Gross $${row.gross} | Net $${row.net}`)
    }
  }
  if (latestTraffic) {
    console.log('------------------------------------------------------------')
    console.log(`Latest Traffic (${latestTraffic.recorded_at.slice(0, 10)}): GSC Indexed=${latestTraffic.gsc_indexed}, Clicks=${latestTraffic.gsc_clicks_28d}, Impr=${latestTraffic.gsc_impressions_28d}, Backlinks Queued=${latestTraffic.backlinks_queued}`)
  }
  console.log('============================================================\n')
}

await runLiveAudit()
