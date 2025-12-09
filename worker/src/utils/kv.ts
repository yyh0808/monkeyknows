/**
 * KV Database Adapter for Worker
 * Provides access to entries, versions, and categories from Cloudflare KV
 */

export interface Entry {
    _id?: string
    slug: string
    title: string
    content?: string
    sections?: Section[]
    tags?: string[]
    category?: string
    locale?: string
    language?: string
    author?: string
    authorId?: string
    views?: number
    latestVersion?: number
    type?: string
    license?: string
    version?: string
    stars?: number
    documentationUrl?: string
    officialWebsiteUrl?: string
    forumUrl?: string
    tutorialVideoUrl?: string
    reliabilityIndex?: number
    securityRisk?: string
    applicableScenarios?: string[]
    comparison?: string[]
    dependencyTopology?: string[]
    createdAt?: string
    updatedAt?: string
}

export interface Section {
    id: string
    type: string
    title: string
    content: string
    order: number
    required?: boolean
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

interface DB {
    users: any[]
    entries: Entry[]
    versions: Version[]
}

/**
 * Read database from KV
 */
export async function readDb(kv: KVNamespace): Promise<DB> {
    try {
        const dbString = await kv.get('db.json', 'text')
        if (!dbString) {
            console.warn('[KV] db.json not found in KV, returning empty DB')
            return { users: [], entries: [], versions: [] }
        }
        return JSON.parse(dbString) as DB
    } catch (error) {
        console.error('[KV] Error reading from KV:', error)
        return { users: [], entries: [], versions: [] }
    }
}

/**
 * Write database to KV
 */
export async function writeDb(kv: KVNamespace, data: DB): Promise<void> {
    try {
        await kv.put('db.json', JSON.stringify(data))
    } catch (error) {
        console.error('[KV] Error writing to KV:', error)
        throw error
    }
}

/**
 * Get all entries
 */
export async function getEntries(kv: KVNamespace): Promise<Entry[]> {
    const db = await readDb(kv)
    return db.entries || []
}

/**
 * Get entry by slug
 */
export async function getEntryBySlug(kv: KVNamespace, slug: string): Promise<Entry | null> {
    const db = await readDb(kv)
    return db.entries.find(e => e.slug === slug) || null
}

/**
 * Create a new entry
 */
export async function createEntry(kv: KVNamespace, entry: Partial<Entry>): Promise<Entry> {
    const db = await readDb(kv)

    const newEntry: Entry = {
        _id: crypto.randomUUID(),
        slug: entry.slug!,
        title: entry.title!,
        sections: entry.sections || [],
        tags: entry.tags || [],
        category: entry.category || 'General',
        locale: entry.locale || entry.language || 'en',
        authorId: entry.authorId,
        views: 0,
        latestVersion: 1,
        ...entry,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    }

    db.entries.push(newEntry)
    await writeDb(kv, db)

    return newEntry
}

/**
 * Update an existing entry
 */
export async function updateEntry(kv: KVNamespace, slug: string, updates: Partial<Entry>): Promise<Entry | null> {
    const db = await readDb(kv)
    const index = db.entries.findIndex(e => e.slug === slug)

    if (index === -1) return null

    const existingEntry = db.entries[index]
    const updatedEntry: Entry = {
        ...existingEntry,
        ...updates,
        latestVersion: (existingEntry.latestVersion || 1) + 1,
        updatedAt: new Date().toISOString(),
    }

    db.entries[index] = updatedEntry
    await writeDb(kv, db)

    return updatedEntry
}

/**
 * Create a new version record
 */
export async function createVersion(kv: KVNamespace, version: Partial<Version>): Promise<Version> {
    const db = await readDb(kv)

    const newVersion: Version = {
        _id: crypto.randomUUID(),
        entry: version.entry!,
        version: version.version!,
        snapshot: version.snapshot,
        editor: version.editor!,
        changeLog: version.changeLog,
        createdAt: new Date().toISOString(),
    }

    db.versions.push(newVersion)
    await writeDb(kv, db)

    return newVersion
}

/**
 * Get categories with counts
 */
export async function getCategories(kv: KVNamespace): Promise<{ slug: string; name: string; count: number }[]> {
    const db = await readDb(kv)
    const stats = new Map<string, { slug: string; name: string; count: number }>()

    for (const entry of db.entries) {
        const categoryName = entry.category || 'General'
        const slug = categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

        if (stats.has(slug)) {
            stats.get(slug)!.count += 1
        } else {
            stats.set(slug, { slug, name: categoryName, count: 1 })
        }
    }

    return Array.from(stats.values()).sort((a, b) => b.count - a.count)
}
