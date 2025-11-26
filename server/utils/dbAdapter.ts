import { resolve } from 'node:path'
import SQLiteAuthDb from './sqliteDb'
import D1AuthDb from './d1Db'
// TODO: Re-enable when Nitro configuration supports MongoDB in Cloudflare Workers
// Currently commented out because MongoDB and AWS SDK are incompatible with Workers
// import MongoContentDb from './mongoDb'
import type { User, RefreshToken, UserPR } from './sqliteDb'
// import type { Entry, Version } from './mongoDb'
import type { D1Database } from './d1Db'
import { db } from './jsonDb'

// TODO: Import from mongoDb.ts when re-enabled
// Temporary type definitions for Entry and Version
export interface Entry {
    _id?: string
    slug: string
    title: string
    content?: string
    sections?: any[]
    tags?: string[]
    category?: string
    locale?: string
    author?: string
    authorId?: string
    views?: number
    latestVersion?: number
    createdAt?: string
    updatedAt?: string
}

export interface Version {
    _id?: string
    entry: string
    version: number
    snapshot: any
    editor: string
    changeLog?: string
    createdAt?: string
}

// Auth Database Interface
export interface AuthDatabase {
    users: {
        findOne: (predicate: (u: User) => boolean) => Promise<User | null>
        findById: (id: string) => Promise<User | null>
        findByEmail?: (email: string) => Promise<User | null>
        findByUsername?: (username: string) => Promise<User | null>
        create: (user: Partial<User>) => Promise<User>
        update: (id: string, updates: Partial<User>) => Promise<User | null>
        updateLastLogin?: (id: string) => Promise<void>
    }
    refreshTokens?: {
        create: (token: Partial<RefreshToken>) => Promise<RefreshToken>
        findByHash: (tokenHash: string) => Promise<(RefreshToken & { user: User }) | null>
        revoke: (tokenHash: string) => Promise<void>
        revokeAllForUser: (userId: string) => Promise<void>
    }
    userPrs?: {
        create: (pr: Partial<UserPR>) => Promise<UserPR>
        findByUserId: (userId: string) => Promise<UserPR[]>
    }
}

// Content Database Interface
interface ContentDatabase {
    entries: {
        find: (predicate: (e: Entry) => boolean) => Promise<Entry[]>
        findOne: (predicate: (e: Entry) => boolean) => Promise<Entry | null>
        create: (entry: Partial<Entry>) => Promise<Entry>
        update: (id: string, updates: Partial<Entry>) => Promise<Entry | null>
    }
    versions: {
        find: (predicate: (v: Version) => boolean) => Promise<Version[]>
        create: (version: Partial<Version>) => Promise<Version>
    }
}

// Adapter for jsonDb to match the async interface
class JsonDbAdapter implements ContentDatabase {
    private event?: any

    // Set the event context for KV access
    setEvent(event: any) {
        this.event = event
    }

    entries = {
        find: async (predicate: (e: any) => boolean) => db.entries.find(predicate, this.event),
        findOne: async (predicate: (e: any) => boolean) => db.entries.findOne(predicate, this.event),
        create: async (entry: any) => db.entries.create(entry, this.event),
        update: async (id: string, updates: any) => db.entries.update(id, updates, this.event)
    }

    versions = {
        find: async (predicate: (v: any) => boolean) => db.versions.find(predicate, this.event),
        create: async (version: any) => db.versions.create(version, this.event)
    }
}

let authDbInstance: SQLiteAuthDb | null = null
let contentDbInstance: ContentDatabase | null = null

// Initialize Auth Database (SQLite for local dev)
function getAuthDb(): SQLiteAuthDb {
    if (authDbInstance) return authDbInstance

    const config = useRuntimeConfig()
    const authDbType = config.authDbType || 'sqlite'

    if (authDbType === 'd1') {
        // In Cloudflare Workers/Pages environment
        // The D1 database will be available via the event context
        // Return null and let the caller use getD1AuthDb instead
        throw new Error('D1 database must be accessed via event context. Use getD1AuthDb(event) instead.')
    }

    // SQLite for local development
    const dbPath = config.authDbPath || resolve(process.cwd(), 'auth.db')
    authDbInstance = new SQLiteAuthDb(dbPath)

    return authDbInstance
}

// Initialize Content Database
function getContentDb(event?: any): ContentDatabase {
    const config = useRuntimeConfig()
    const contentDbType = config.contentDbType || 'json'

    // TODO: Re-enable MongoDB when Nitro configuration supports it in Cloudflare Workers
    // if (contentDbType === 'mongodb') {
    //     const mongoUri = config.mongodbUri
    //     if (!mongoUri) {
    //         throw new Error('MONGODB_URI is required when CONTENT_DB_TYPE is mongodb')
    //     }
    //     return new MongoContentDb(mongoUri)
    // } else {
    // Default to JSON file database (KV in Cloudflare Workers)
    const adapter = new JsonDbAdapter()
    if (event) {
        adapter.setEvent(event)
    }
    return adapter
    // }
}

// Helper to get D1 auth database from event context (for Cloudflare)
function getD1AuthDb(event: any): D1Database | null {
    // In Cloudflare environment, D1 database is bound to event.context.cloudflare.env.DB
    if (event?.context?.cloudflare?.env?.DB) {
        return event.context.cloudflare.env.DB as D1Database
    }
    return null
}

// Helper to get unified AuthDatabase from event (D1 or SQLite)
function getAuthDbFromEvent(event: any): AuthDatabase {
    const d1 = getD1AuthDb(event)
    if (d1) {
        return new D1AuthDb(d1) as unknown as AuthDatabase
    }
    return authDb
}

// Safe getter that doesn't throw (for use in API handlers)
function getSafeAuthDb(): SQLiteAuthDb | null {
    try {
        return getAuthDb()
    } catch {
        return null
    }
}

// Export the database instances
export const authDb = getSafeAuthDb() || {
    users: {
        findOne: async () => null,
        findById: async () => null,
        create: async () => { throw new Error('Auth DB not available') },
        update: async () => null
    }
} as unknown as SQLiteAuthDb

// Remove cached instance since we need event-specific instances
// export const contentDb = getContentDb()

// Helper to get content database with event context
export function getContentDbFromEvent(event?: any): ContentDatabase {
    return getContentDb(event)
}

// Helper to get all entries (for search/listing)
export async function getEntries(event?: any): Promise<Entry[]> {
    const db = getContentDb(event)
    // Return all entries
    return db.entries.find(() => true)
}

// Backward compatibility: export a default contentDb instance (without event)
// This will work in local dev but won't have KV access in Workers
export const contentDb = getContentDb()

// Export types and helpers
export type { ContentDatabase, User, RefreshToken, UserPR }
export { getD1AuthDb, getAuthDb, getSafeAuthDb, getAuthDbFromEvent, getContentDb }
