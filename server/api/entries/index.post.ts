import { authDb, contentDb, getD1AuthDb } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
    const token = getCookie(event, 'auth_token')
    if (!token) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const config = useRuntimeConfig()
    let userId
    try {
        const jwt = await import('jsonwebtoken')
        const decoded = jwt.default.verify(token, config.jwtSecret) as any
        userId = decoded.id
    } catch (e) {
        throw createError({ statusCode: 401, statusMessage: 'Invalid token' })
    }

    const body = await readBody(event)
    const { title, content, infobox, tags } = body

    if (!title) {
        throw createError({ statusCode: 400, statusMessage: 'Title is required' })
    }

    const slug = body.slug || generateSlug(title)

    // Check if slug exists
    const existing = await contentDb.entries.findOne(e => e.slug === slug)
    if (existing) {
        throw createError({ statusCode: 409, statusMessage: 'Entry with this slug already exists' })
    }

    const entry = await contentDb.entries.create({
        slug,
        title,
        infobox,
        sections: [{ title: 'Introduction', content: content || '' }],
        tags,
        author: userId,
        latestVersion: 1
    })

    await contentDb.versions.create({
        entry: entry._id,
        version: 1,
        snapshot: JSON.parse(JSON.stringify(entry)),
        editor: userId,
        changeLog: 'Initial creation'
    })

    return entry
})
