import { getEntries } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
    const query = getQuery(event)
    const q = query.q as string
    const category = query.category as string
    const tag = query.tag as string

    // @ts-ignore
    const allEntries = await getEntries()

    let results = allEntries

    if (q) {
        const lowerQ = q.toLowerCase()
        results = results.filter((entry: any) => {
            const title = entry.title?.toLowerCase() || ''
            const content = entry.content?.toLowerCase() || ''
            const tags = entry.tags || []
            return title.includes(lowerQ) || content.includes(lowerQ) || tags.some((t: string) => t.toLowerCase().includes(lowerQ))
        })
    }

    if (category) {
        results = results.filter((entry: any) => entry.category === category)
    }

    if (tag) {
        results = results.filter((entry: any) => entry.tags.includes(tag))
    }

    // Sort by date desc
    results.sort((a: any, b: any) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

    return results.map((entry: any) => ({
        slug: entry.slug,
        title: entry.title,
        excerpt: entry.content.substring(0, 150) + '...',
        author: entry.authorId, // In real app, fetch user name
        date: new Date(entry.updatedAt).toLocaleDateString(),
        tags: entry.tags,
        category: entry.category
    }))
})
