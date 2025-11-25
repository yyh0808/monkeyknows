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
            // Extract content from content field or sections
            const rawContent = entry.content || entry.sections?.map((s: any) => s.content).join(' ') || ''
            const content = rawContent.toLowerCase()
            const tags = entry.tags || []
            return title.includes(lowerQ) || content.includes(lowerQ) || tags.some((t: string) => t.toLowerCase().includes(lowerQ))
        })
    }

    if (category) {
        const normalizedCategory = category.toLowerCase()
        results = results.filter((entry: any) => entry.category?.toLowerCase() === normalizedCategory)
    }

    if (tag) {
        const normalizedTag = tag.toLowerCase()
        results = results.filter((entry: any) => entry.tags?.some((t: string) => t.toLowerCase() === normalizedTag))
    }

    // Sort by date desc
    results.sort((a: any, b: any) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

    return results.map((entry: any) => {
        // Use existing excerpt or extract content from content field or sections for excerpt
        let plainText = ''
        if (entry.excerpt) {
            plainText = entry.excerpt
        } else {
            const content = entry.content || entry.sections?.map((s: any) => s.content).join(' ') || ''
            plainText = content.replace(/[#*`\n]/g, ' ').replace(/\s+/g, ' ').trim()
        }

        return {
            slug: entry.slug,
            title: entry.title,
            excerpt: plainText.substring(0, 150) + (plainText.length > 150 ? '...' : ''),
            author: entry.authorId, // In real app, fetch user name
            date: new Date(entry.updatedAt).toLocaleDateString(),
            updatedAt: entry.updatedAt,
            tags: entry.tags,
            category: entry.category
        }
    })
})
