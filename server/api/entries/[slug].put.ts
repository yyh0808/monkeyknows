import jwt from 'jsonwebtoken'
import { contentDb } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
    const slug = getRouterParam(event, 'slug')

    const token = getCookie(event, 'auth_token')
    if (!token) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const config = useRuntimeConfig()
    let userId
    try {
        const decoded = jwt.verify(token, config.jwtSecret) as any
        userId = decoded.id
    } catch (e) {
        throw createError({ statusCode: 401, statusMessage: 'Invalid token' })
    }

    const entry = await contentDb.entries.findOne(e => e.slug === slug)
    if (!entry) {
        throw createError({ statusCode: 404, statusMessage: 'Entry not found' })
    }

    const body = await readBody(event)
    const { title, content, infobox, tags, changeLog } = body

    const updates: any = {}
    if (title) updates.title = title
    if (infobox) updates.infobox = infobox
    if (tags) updates.tags = tags
    if (content) {
        if (entry.sections.length > 0) {
            entry.sections[0].content = content
        } else {
            entry.sections.push({ title: 'Introduction', content })
        }
        updates.sections = entry.sections
    }

    updates.latestVersion = (entry.latestVersion || 1) + 1

    const updatedEntry = await contentDb.entries.update(entry._id, updates)

    await contentDb.versions.create({
        entry: entry._id,
        version: updates.latestVersion,
        snapshot: JSON.parse(JSON.stringify(updatedEntry)),
        editor: userId,
        changeLog: changeLog || 'Update'
    })

    return updatedEntry
})
