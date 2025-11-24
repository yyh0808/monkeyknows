import { authDb, contentDb, getD1AuthDb } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
    const slug = getRouterParam(event, 'slug')

    const entry = await contentDb.entries.findOne(e => e.slug === slug)

    if (!entry) {
        throw createError({ statusCode: 404, statusMessage: 'Entry not found' })
    }

    // Get the appropriate auth database (D1 for Cloudflare, SQLite for local)
    const db = getD1AuthDb(event) || authDb

    // Populate author (simple version)
    const author = await db.users.findById(entry.author)
    const entryWithAuthor = { ...entry, author: author ? { username: author.username } : null }

    return entryWithAuthor
})
