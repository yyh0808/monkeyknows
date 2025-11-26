import { getContentDbFromEvent } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
    const query = getQuery(event)
    const q = query.q as string

    if (!q) return []

    // Get content database with event context for KV access
    const contentDb = getContentDbFromEvent(event)

    const regex = new RegExp(q, 'i')
    const entries = await contentDb.entries.find(e => regex.test(e.title) || (e.tags && e.tags.some((t: string) => regex.test(t))))

    return entries
        .slice(0, 10)
        .map(e => ({ title: e.title, slug: e.slug, tags: e.tags }))
})
