import { authDb, getContentDbFromEvent, getD1AuthDb } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
    const slug = getRouterParam(event, 'slug')

    // Get content database with event context for KV access
    const contentDb = getContentDbFromEvent(event)

    const entry = await contentDb.entries.findOne(e => e.slug === slug)
    if (!entry) {
        throw createError({ statusCode: 404, statusMessage: 'Entry not found' })
    }

    // Get the appropriate auth database (D1 for Cloudflare, SQLite for local)
    const db = getD1AuthDb(event) || authDb

    const allVersions = await contentDb.versions.find(v => v.entry === entry._id)
    const versions = allVersions
        .sort((a, b) => b.version - a.version)

    // Populate editor info for each version
    const versionsWithEditors = await Promise.all(
        versions.map(async v => {
            const editor = await db.users.findById(v.editor)
            return {
                ...v,
                editor: editor ? { username: editor.username } : null
            }
        })
    )

    return versionsWithEditors
})
