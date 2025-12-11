import { tutorialsDb } from '~/server/utils/jsonDb'

// Tutorial topics list API
// GET /api/tutorials?locale=en&tag=Frontend
export default defineEventHandler(async (event) => {
    const query = getQuery(event)
    const locale = (query.locale as string) || 'en'
    const tag = query.tag as string | undefined

    let topics = await tutorialsDb.topics.findAll(event)

    // Filter by locale
    topics = topics.filter(t => t.locale === locale)

    // Filter by tag if provided
    if (tag) {
        topics = topics.filter(t => 
            t.tags.some(tg => tg.toLowerCase() === tag.toLowerCase())
        )
    }

    // Get article count for each topic
    const topicsWithCount = await Promise.all(
        topics.map(async (topic) => {
            const articleCount = await tutorialsDb.articles.getArticleCount(topic.slug, event)
            return {
                ...topic,
                articleCount
            }
        })
    )

    // Get all unique tags for filtering
    const allTags = await tutorialsDb.topics.getAllTags(event)

    return {
        topics: topicsWithCount,
        tags: allTags,
        total: topicsWithCount.length
    }
})

