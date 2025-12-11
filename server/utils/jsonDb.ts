import type { H3Event } from 'h3'

// Type definitions
interface DB {
    users: any[]
    entries: any[]
    versions: any[]
}

// Tutorial data types
export interface TutorialTopic {
    slug: string
    title: string
    description: string
    icon: string
    tags: string[]
    locale: string
    order: number
    createdAt: string
    updatedAt: string
}

export interface TutorialArticle {
    slug: string
    topicSlug: string
    title: string
    content: string
    locale: string
    order: number
    createdAt: string
    updatedAt: string
}

interface TutorialsDB {
    topics: TutorialTopic[]
    articles: TutorialArticle[]
}

// Check if running in Cloudflare Workers environment
const isCloudflare = typeof process === 'undefined' || !process.versions?.node

// Cache for KV data (only in Workers environment)
let cachedDb: DB | null = null
let cacheTimestamp = 0
const CACHE_TTL = 60000 // 1 minute cache

// Cache for tutorials data
let cachedTutorialsDb: TutorialsDB | null = null
let tutorialsCacheTimestamp = 0

/**
 * Initialize/Read database from KV (Cloudflare) or file system (local)
 */
async function initDb(event?: H3Event): Promise<DB> {
    // Cloudflare Workers environment - read from KV
    if (isCloudflare || event?.context?.cloudflare?.env?.CONTENT_KV) {
        const kv = event?.context?.cloudflare?.env?.CONTENT_KV

        if (!kv) {
            console.warn('[jsonDb] Running in Cloudflare but CONTENT_KV binding not found')
            return { users: [], entries: [], versions: [] }
        }

        // Use cache if available and fresh
        const now = Date.now()
        if (cachedDb && (now - cacheTimestamp) < CACHE_TTL) {
            return cachedDb
        }

        try {
            const dbString = await kv.get('db.json', 'text')
            if (!dbString) {
                console.warn('[jsonDb] db.json not found in KV, returning empty DB')
                const emptyDb: DB = { users: [], entries: [], versions: [] }
                cachedDb = emptyDb
                cacheTimestamp = now
                return emptyDb
            }

            const db = JSON.parse(dbString) as DB
            cachedDb = db
            cacheTimestamp = now
            return db
        } catch (error) {
            console.error('[jsonDb] Error reading from KV:', error)
            return { users: [], entries: [], versions: [] }
        }
    }

    // Local development - read from file system
    const { existsSync, readFileSync, writeFileSync } = await import('node:fs')
    const { resolve } = await import('node:path')
    const { fileURLToPath } = await import('node:url')

    const ROOT_DIR = fileURLToPath(new URL('../..', import.meta.url))
    const DEFAULT_DB_PATH = resolve(ROOT_DIR, 'db.json')
    const CUSTOM_DB_PATH = process.env.DB_JSON_PATH
        ? resolve(process.cwd(), process.env.DB_JSON_PATH)
        : null
    const DB_PATH = CUSTOM_DB_PATH || DEFAULT_DB_PATH

    if (!existsSync(DB_PATH)) {
        const initialDb: DB = { users: [], entries: [], versions: [] }
        writeFileSync(DB_PATH, JSON.stringify(initialDb, null, 2))
        return initialDb
    }

    return JSON.parse(readFileSync(DB_PATH, 'utf-8'))
}

/**
 * Write database (only works in local development)
 */
async function writeDb(data: DB): Promise<void> {
    if (isCloudflare) {
        console.warn('[jsonDb] Write operations not supported in Cloudflare Workers environment')
        console.warn('[jsonDb] Please update KV manually or use MongoDB for dynamic content')
        return
    }

    const { writeFileSync } = await import('node:fs')
    const { resolve } = await import('node:path')
    const { fileURLToPath } = await import('node:url')

    const ROOT_DIR = fileURLToPath(new URL('../..', import.meta.url))
    const DEFAULT_DB_PATH = resolve(ROOT_DIR, 'db.json')
    const CUSTOM_DB_PATH = process.env.DB_JSON_PATH
        ? resolve(process.cwd(), process.env.DB_JSON_PATH)
        : null
    const DB_PATH = CUSTOM_DB_PATH || DEFAULT_DB_PATH

    writeFileSync(DB_PATH, JSON.stringify(data, null, 2))

    // Clear cache after write
    cachedDb = null
}

/**
 * Initialize/Read tutorials database from KV (Cloudflare) or file system (local)
 */
async function initTutorialsDb(event?: H3Event): Promise<TutorialsDB> {
    // Cloudflare Workers environment - read from KV
    if (isCloudflare || event?.context?.cloudflare?.env?.CONTENT_KV) {
        const kv = event?.context?.cloudflare?.env?.CONTENT_KV

        if (!kv) {
            console.warn('[jsonDb] Running in Cloudflare but CONTENT_KV binding not found')
            return { topics: [], articles: [] }
        }

        // Use cache if available and fresh
        const now = Date.now()
        if (cachedTutorialsDb && (now - tutorialsCacheTimestamp) < CACHE_TTL) {
            return cachedTutorialsDb
        }

        try {
            const dbString = await kv.get('tutorials.json', 'text')
            if (!dbString) {
                console.warn('[jsonDb] tutorials.json not found in KV, returning empty DB')
                const emptyDb: TutorialsDB = { topics: [], articles: [] }
                cachedTutorialsDb = emptyDb
                tutorialsCacheTimestamp = now
                return emptyDb
            }

            const db = JSON.parse(dbString) as TutorialsDB
            cachedTutorialsDb = db
            tutorialsCacheTimestamp = now
            return db
        } catch (error) {
            console.error('[jsonDb] Error reading tutorials from KV:', error)
            return { topics: [], articles: [] }
        }
    }

    // Local development - read from file system
    const { existsSync, readFileSync } = await import('node:fs')
    const { resolve } = await import('node:path')
    const { fileURLToPath } = await import('node:url')

    const ROOT_DIR = fileURLToPath(new URL('../..', import.meta.url))
    const TUTORIALS_PATH = resolve(ROOT_DIR, 'tutorials.json')

    if (!existsSync(TUTORIALS_PATH)) {
        console.warn('[jsonDb] tutorials.json not found, returning empty DB')
        return { topics: [], articles: [] }
    }

    return JSON.parse(readFileSync(TUTORIALS_PATH, 'utf-8'))
}

/**
 * Database adapter with helper methods
 * Note: All methods now accept an optional H3Event for KV access
 */
export const db = {
    read: (event?: H3Event): Promise<DB> => initDb(event),
    write: (data: DB): Promise<void> => writeDb(data),

    // Helpers for users
    users: {
        find: async (predicate: (u: any) => boolean, event?: H3Event) => {
            const data = await initDb(event)
            return data.users.filter(predicate)
        },
        findOne: async (predicate: (u: any) => boolean, event?: H3Event) => {
            const data = await initDb(event)
            return data.users.find(predicate)
        },
        create: async (user: any, event?: H3Event) => {
            const data = await initDb(event)
            user._id = crypto.randomUUID()
            user.createdAt = new Date().toISOString()
            user.updatedAt = new Date().toISOString()
            data.users.push(user)
            await writeDb(data)
            return user
        },
        findById: async (id: string, event?: H3Event) => {
            const data = await initDb(event)
            return data.users.find((u: any) => u._id === id)
        }
    },

    // Helpers for entries
    entries: {
        find: async (predicate: (e: any) => boolean, event?: H3Event) => {
            const data = await initDb(event)
            return data.entries.filter(predicate)
        },
        findOne: async (predicate: (e: any) => boolean, event?: H3Event) => {
            const data = await initDb(event)
            return data.entries.find(predicate)
        },
        create: async (entry: any, event?: H3Event) => {
            const data = await initDb(event)
            entry._id = crypto.randomUUID()
            entry.createdAt = new Date().toISOString()
            entry.updatedAt = new Date().toISOString()
            data.entries.push(entry)
            await writeDb(data)
            return entry
        },
        update: async (id: string, updates: any, event?: H3Event) => {
            const data = await initDb(event)
            const index = data.entries.findIndex((e: any) => e._id === id)
            if (index !== -1) {
                data.entries[index] = {
                    ...data.entries[index],
                    ...updates,
                    updatedAt: new Date().toISOString()
                }
                await writeDb(data)
                return data.entries[index]
            }
            return null
        }
    },

    // Helpers for versions
    versions: {
        find: async (predicate: (v: any) => boolean, event?: H3Event) => {
            const data = await initDb(event)
            return data.versions.filter(predicate)
        },
        create: async (version: any, event?: H3Event) => {
            const data = await initDb(event)
            version._id = crypto.randomUUID()
            version.createdAt = new Date().toISOString()
            data.versions.push(version)
            await writeDb(data)
            return version
        }
    }
}

/**
 * Tutorials database adapter with helper methods
 * Read-only operations for tutorial topics and articles
 */
export const tutorialsDb = {
    read: (event?: H3Event): Promise<TutorialsDB> => initTutorialsDb(event),

    // Helpers for topics
    topics: {
        findAll: async (event?: H3Event): Promise<TutorialTopic[]> => {
            const data = await initTutorialsDb(event)
            return data.topics.sort((a, b) => a.order - b.order)
        },
        find: async (predicate: (t: TutorialTopic) => boolean, event?: H3Event): Promise<TutorialTopic[]> => {
            const data = await initTutorialsDb(event)
            return data.topics.filter(predicate).sort((a, b) => a.order - b.order)
        },
        findOne: async (predicate: (t: TutorialTopic) => boolean, event?: H3Event): Promise<TutorialTopic | undefined> => {
            const data = await initTutorialsDb(event)
            return data.topics.find(predicate)
        },
        findBySlug: async (slug: string, event?: H3Event): Promise<TutorialTopic | undefined> => {
            const data = await initTutorialsDb(event)
            return data.topics.find(t => t.slug === slug)
        },
        findByTag: async (tag: string, event?: H3Event): Promise<TutorialTopic[]> => {
            const data = await initTutorialsDb(event)
            return data.topics
                .filter(t => t.tags.some(tg => tg.toLowerCase() === tag.toLowerCase()))
                .sort((a, b) => a.order - b.order)
        },
        findByLocale: async (locale: string, event?: H3Event): Promise<TutorialTopic[]> => {
            const data = await initTutorialsDb(event)
            return data.topics
                .filter(t => t.locale === locale)
                .sort((a, b) => a.order - b.order)
        },
        getAllTags: async (event?: H3Event): Promise<string[]> => {
            const data = await initTutorialsDb(event)
            const tagsSet = new Set<string>()
            data.topics.forEach(t => t.tags.forEach(tag => tagsSet.add(tag)))
            return Array.from(tagsSet).sort()
        }
    },

    // Helpers for articles
    articles: {
        findAll: async (event?: H3Event): Promise<TutorialArticle[]> => {
            const data = await initTutorialsDb(event)
            return data.articles.sort((a, b) => a.order - b.order)
        },
        find: async (predicate: (a: TutorialArticle) => boolean, event?: H3Event): Promise<TutorialArticle[]> => {
            const data = await initTutorialsDb(event)
            return data.articles.filter(predicate).sort((a, b) => a.order - b.order)
        },
        findOne: async (predicate: (a: TutorialArticle) => boolean, event?: H3Event): Promise<TutorialArticle | undefined> => {
            const data = await initTutorialsDb(event)
            return data.articles.find(predicate)
        },
        findByTopicSlug: async (topicSlug: string, event?: H3Event): Promise<TutorialArticle[]> => {
            const data = await initTutorialsDb(event)
            return data.articles
                .filter(a => a.topicSlug === topicSlug)
                .sort((a, b) => a.order - b.order)
        },
        findByTopicAndSlug: async (topicSlug: string, articleSlug: string, event?: H3Event): Promise<TutorialArticle | undefined> => {
            const data = await initTutorialsDb(event)
            return data.articles.find(a => a.topicSlug === topicSlug && a.slug === articleSlug)
        },
        findByLocale: async (locale: string, event?: H3Event): Promise<TutorialArticle[]> => {
            const data = await initTutorialsDb(event)
            return data.articles
                .filter(a => a.locale === locale)
                .sort((a, b) => a.order - b.order)
        },
        getArticleCount: async (topicSlug: string, event?: H3Event): Promise<number> => {
            const data = await initTutorialsDb(event)
            return data.articles.filter(a => a.topicSlug === topicSlug).length
        }
    }
}
