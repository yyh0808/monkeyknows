/**
 * Entries API Handlers
 * Handles all entry-related operations
 */

import { getEntries, getEntryBySlug, createEntry, updateEntry, createVersion, type Entry } from '../utils/kv'

interface Env {
    CONTENT_KV: KVNamespace
    JWT_SECRET?: string
}

/**
 * GET /api/entries - List all entries with optional filtering
 */
export async function handleListEntries(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const locale = url.searchParams.get('locale') || url.searchParams.get('language') || 'en'
    const category = url.searchParams.get('category')
    const tag = url.searchParams.get('tag')

    let entries = await getEntries(env.CONTENT_KV)

    // Filter by locale
    if (locale) {
        entries = entries.filter(e => (e.locale || e.language || 'en') === locale)
    }

    // Filter by category
    if (category) {
        const normalizedCategory = category.toLowerCase()
        entries = entries.filter(e => e.category?.toLowerCase() === normalizedCategory)
    }

    // Filter by tag
    if (tag) {
        const normalizedTag = tag.toLowerCase()
        entries = entries.filter(e => e.tags?.some(t => t.toLowerCase() === normalizedTag))
    }

    // Sort by date desc
    entries.sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())

    return Response.json(entries)
}

/**
 * GET /api/entries/search - Search entries
 */
export async function handleSearchEntries(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const q = url.searchParams.get('q') || ''
    const category = url.searchParams.get('category')
    const tag = url.searchParams.get('tag')
    const locale = url.searchParams.get('locale') || 'en'

    let entries = await getEntries(env.CONTENT_KV)

    // Search query
    if (q) {
        const lowerQ = q.toLowerCase()
        entries = entries.filter(entry => {
            const title = entry.title?.toLowerCase() || ''
            const rawContent = entry.content || entry.sections?.map(s => s.content).join(' ') || ''
            const content = rawContent.toLowerCase()
            const tags = entry.tags || []
            return title.includes(lowerQ) || content.includes(lowerQ) || tags.some(t => t.toLowerCase().includes(lowerQ))
        })
    }

    // Filter by category
    if (category) {
        const normalizedCategory = category.toLowerCase()
        entries = entries.filter(e => e.category?.toLowerCase() === normalizedCategory)
    }

    // Filter by tag
    if (tag) {
        const normalizedTag = tag.toLowerCase()
        entries = entries.filter(e => e.tags?.some(t => t.toLowerCase() === normalizedTag))
    }

    // Filter by locale
    if (locale) {
        entries = entries.filter(e => (e.locale || e.language || 'en') === locale)
    }

    // Sort by date desc
    entries.sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())

    // Return search results with excerpts
    const results = entries.map(entry => {
        let plainText = ''
        if (entry.content) {
            plainText = entry.content
        } else if (entry.sections) {
            plainText = entry.sections.map(s => s.content).join(' ')
        }
        plainText = plainText.replace(/[#*`\n]/g, ' ').replace(/\s+/g, ' ').trim()

        return {
            slug: entry.slug,
            title: entry.title,
            excerpt: plainText.substring(0, 150) + (plainText.length > 150 ? '...' : ''),
            author: entry.authorId,
            date: entry.updatedAt ? new Date(entry.updatedAt).toLocaleDateString() : '',
            updatedAt: entry.updatedAt,
            tags: entry.tags,
            category: entry.category,
        }
    })

    return Response.json(results)
}

/**
 * GET /api/entries/:slug - Get single entry by slug
 */
export async function handleGetEntry(request: Request, env: Env, slug: string): Promise<Response> {
    const entry = await getEntryBySlug(env.CONTENT_KV, slug)

    if (!entry) {
        return Response.json({ error: 'Entry not found' }, { status: 404 })
    }

    return Response.json(entry)
}

/**
 * POST /api/entries - Create new entry
 * Requires Authorization header with JWT token
 * 
 * Request body:
 * {
 *   title: string (required)
 *   slug?: string (optional, auto-generated from title)
 *   language: string (required)
 *   category: string (required)
 *   tags?: string[]
 *   sections: Section[] (required, at least one)
 *   ...other metadata fields
 * }
 */
export async function handleCreateEntry(request: Request, env: Env): Promise<Response> {
    // Parse request body
    let body: any
    try {
        body = await request.json()
    } catch {
        return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const { title, sections, tags, authorId, ...otherFields } = body

    // Validate required fields
    if (!title) {
        return Response.json({ error: 'Title is required' }, { status: 400 })
    }

    if (!sections || !Array.isArray(sections) || sections.length === 0) {
        return Response.json({ error: 'At least one section is required' }, { status: 400 })
    }

    // Generate slug if not provided
    const slug = body.slug || generateSlug(title)

    // Check if slug exists
    const existing = await getEntryBySlug(env.CONTENT_KV, slug)
    if (existing) {
        return Response.json({ error: 'Entry with this slug already exists' }, { status: 409 })
    }

    // Create entry data
    const entryData: Partial<Entry> = {
        slug,
        title,
        sections,
        tags: tags || [],
        authorId: authorId || 'anonymous',
        category: otherFields.category || 'General',
        locale: otherFields.language || otherFields.locale || 'en',
        ...otherFields,
    }

    try {
        const entry = await createEntry(env.CONTENT_KV, entryData)

        // Create initial version
        await createVersion(env.CONTENT_KV, {
            entry: entry._id!,
            version: 1,
            snapshot: JSON.parse(JSON.stringify(entry)),
            editor: authorId || 'anonymous',
            changeLog: 'Initial creation',
        })

        return Response.json({
            success: true,
            entry,
            message: 'Entry created successfully'
        }, { status: 201 })
    } catch (error: any) {
        console.error('[API] Error creating entry:', error)
        return Response.json({
            error: 'Failed to create entry',
            details: error.message
        }, { status: 500 })
    }
}

/**
 * PUT /api/entries/:slug - Edit existing entry
 * Requires Authorization header with JWT token
 * 
 * Request body:
 * {
 *   title?: string
 *   sections?: Section[]
 *   tags?: string[]
 *   changeLog: string (required - describe changes)
 *   ...other fields to update
 * }
 */
export async function handleUpdateEntry(request: Request, env: Env, slug: string): Promise<Response> {
    // Check if entry exists
    const existingEntry = await getEntryBySlug(env.CONTENT_KV, slug)
    if (!existingEntry) {
        return Response.json({ error: 'Entry not found' }, { status: 404 })
    }

    // Parse request body
    let body: any
    try {
        body = await request.json()
    } catch {
        return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const { changeLog, editorId, ...updates } = body

    // Validate changeLog for edit operations
    if (!changeLog) {
        return Response.json({ error: 'changeLog is required for updates' }, { status: 400 })
    }

    // Validate sections if provided
    if (updates.sections) {
        if (!Array.isArray(updates.sections) || updates.sections.length === 0) {
            return Response.json({ error: 'Sections must be a non-empty array' }, { status: 400 })
        }
    }

    try {
        const updatedEntry = await updateEntry(env.CONTENT_KV, slug, updates)

        if (!updatedEntry) {
            return Response.json({ error: 'Failed to update entry' }, { status: 500 })
        }

        // Create new version
        await createVersion(env.CONTENT_KV, {
            entry: updatedEntry._id!,
            version: updatedEntry.latestVersion || 1,
            snapshot: JSON.parse(JSON.stringify(updatedEntry)),
            editor: editorId || 'anonymous',
            changeLog,
        })

        return Response.json({
            success: true,
            entry: updatedEntry,
            message: 'Entry updated successfully'
        })
    } catch (error: any) {
        console.error('[API] Error updating entry:', error)
        return Response.json({
            error: 'Failed to update entry',
            details: error.message
        }, { status: 500 })
    }
}

/**
 * Generate URL-friendly slug from title
 */
function generateSlug(title: string): string {
    return title
        .toLowerCase()
        .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
        .replace(/(^-|-$)/g, '')
}
