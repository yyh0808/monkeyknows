#!/usr/bin/env node
/**
 * Migration script to migrate users from db.json to SQLite database
 * Run this script to migrate existing user data before switching to SQLite
 */

import { resolve } from 'node:path'
import { existsSync, readFileSync } from 'node:fs'
import Database from 'better-sqlite3'

const DB_JSON_PATH = resolve(process.cwd(), 'db.json')
const SQLITE_PATH = resolve(process.cwd(), 'auth.db')

interface JsonDbUser {
    _id: string
    username: string
    email: string
    password: string
    role: string
    createdAt: string
    updatedAt: string
}

interface JsonDb {
    users: JsonDbUser[]
    entries: any[]
    versions: any[]
}

function migrateUsers() {
    console.log('🔄 Starting user migration from db.json to SQLite...\n')

    // Check if db.json exists
    if (!existsSync(DB_JSON_PATH)) {
        console.log('❌ db.json not found. Nothing to migrate.')
        return
    }

    // Read db.json
    const jsonData: JsonDb = JSON.parse(readFileSync(DB_JSON_PATH, 'utf-8'))
    console.log(`📁 Found ${jsonData.users?.length || 0} users in db.json`)

    if (!jsonData.users || jsonData.users.length === 0) {
        console.log('ℹ️  No users to migrate.')
        return
    }

    // Initialize SQLite database
    const db = new Database(SQLITE_PATH)

    // Create users table
    db.prepare(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT,
        role TEXT DEFAULT 'user',
        avatar_url TEXT,
        email_verified INTEGER DEFAULT 0,
        oauth_provider TEXT,
        oauth_provider_id TEXT,
        last_login_at TEXT,
        login_count INTEGER DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `).run()

    // Create refresh_tokens table
    db.prepare(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        token_hash TEXT NOT NULL,
        device_info TEXT,
        ip_address TEXT,
        expires_at TEXT NOT NULL,
        revoked INTEGER DEFAULT 0,
        created_at TEXT NOT NULL,
        last_used_at TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `).run()

    // Create user_prs table
    db.prepare(`
      CREATE TABLE IF NOT EXISTS user_prs (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        pr_number INTEGER NOT NULL,
        pr_url TEXT NOT NULL,
        entry_slug TEXT NOT NULL,
        action_type TEXT NOT NULL,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `).run()

    // Prepare insert statement
    const insertStmt = db.prepare(`
        INSERT OR REPLACE INTO users (id, username, email, password, role, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    // Migrate users
    let migratedCount = 0
    const migrateTransaction = db.transaction((users: JsonDbUser[]) => {
        for (const user of users) {
            try {
                insertStmt.run(
                    user._id,
                    user.username,
                    user.email,
                    user.password,
                    user.role,
                    user.createdAt || new Date().toISOString(),
                    user.updatedAt || new Date().toISOString()
                )
                migratedCount++
            } catch (error: any) {
                console.error(`⚠️  Failed to migrate user ${user.username}:`, error.message)
            }
        }
    })

    migrateTransaction(jsonData.users)
    db.close()

    console.log(`\n✅ Migration complete! Migrated ${migratedCount} users to SQLite.`)
    console.log(`📊 SQLite database created at: ${SQLITE_PATH}`)
    console.log('\n💡 Note: db.json will remain unchanged. Entries and versions will continue using db.json for local development.')
}

// Run migration
try {
    migrateUsers()
} catch (error: any) {
    console.error('❌ Migration failed:', error.message)
    process.exit(1)
}
