import { resolve } from 'node:path'
import SQLiteAuthDb from './sqliteDb'
import D1AuthDb from './d1Db'
import MongoContentDb from './mongoDb'
import type { User } from './sqliteDb'
import type { Entry, Version } from './mongoDb'
import type { D1Database } from './d1Db'
import { db } from './jsonDb'

// Auth Database Interface
interface AuthDatabase {
    users: {
        findOne: (predicate: (u: User) => boolean) => Promise<User | null>
        findById: (id: string) => Promise<User | null>
        create: (user: Partial<User>) => Promise<User>
        update: (id: string, updates: Partial<User>) => Promise<User | null>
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
    entries = {
        find: async (predicate: (e: any) => boolean) => db.entries.find(predicate),
        findOne: async (predicate: (e: any) => boolean) => db.entries.findOne(predicate),
        create: async (entry: any) => db.entries.create(entry),
        update: async (id: string, updates: any) => db.entries.update(id, updates)
    }

    versions = {
        find: async (predicate: (v: any) => boolean) => db.versions.find(predicate),
        create: async (version: any) => db.versions.create(version)
    }
}

let authDbInstance: AuthDatabase | null = null
let contentDbInstance: ContentDatabase | null = null

// Initialize Auth Database
function getAuthDb(): AuthDatabase {
    if (authDbInstance) return authDbInstance

    const config = useRuntimeConfig()
    const authDbType = config.authDbType || 'sqlite'

    if (authDbType === 'd1') {
        // In Cloudflare Workers/Pages environment
        // The D1 database will be available via the event context
        // This will be handled in the API routes directly
        throw new Error('D1 database must be accessed via event context')
    } else {
        // SQLite for local development
        const dbPath = config.authDbPath || resolve(process.cwd(), 'auth.db')
        authDbInstance = new SQLiteAuthDb(dbPath)
    }

    return authDbInstance
}

// Initialize Content Database
function getContentDb(): ContentDatabase {
    if (contentDbInstance) return contentDbInstance

    const config = useRuntimeConfig()
    const contentDbType = config.contentDbType || 'json'

    if (contentDbType === 'mongodb') {
        const mongoUri = config.mongodbUri
        if (!mongoUri) {
            throw new Error('MONGODB_URI is required when CONTENT_DB_TYPE is mongodb')
        }
        contentDbInstance = new MongoContentDb(mongoUri)
    } else {
        // Default to JSON file database
        contentDbInstance = new JsonDbAdapter()
    }

    return contentDbInstance
}

// Helper to get D1 auth database from event context (for Cloudflare)
function getD1AuthDb(event: any): AuthDatabase | null {
    // In Cloudflare environment, D1 database is bound to event.context.cloudflare.env.DB
    if (event?.context?.cloudflare?.env?.DB) {
        const d1Database = event.context.cloudflare.env.DB as D1Database
        return new D1AuthDb(d1Database)
    }
    return null
}

// Export the database instances
export const authDb = getAuthDb()
export const contentDb = getContentDb()

// Helper to get all entries (for search/listing)
export async function getEntries(): Promise<Entry[]> {
    const db = getContentDb()
    // Return all entries
    return db.entries.find(() => true)
}

// Export types and helpers
export type { AuthDatabase, ContentDatabase, User, Entry, Version }
export { getD1AuthDb }
