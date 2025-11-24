
export default defineEventHandler(async (event) => {
    const query = getQuery(event)
    const q = query.q as string

    if (!q) return []

    const regex = new RegExp(q, 'i')
    const entries = db.entries.find(e => regex.test(e.title) || (e.tags && e.tags.some((t: string) => regex.test(t))))
        .slice(0, 10)
        .map(e => ({ title: e.title, slug: e.slug, tags: e.tags }))

    return entries
})
