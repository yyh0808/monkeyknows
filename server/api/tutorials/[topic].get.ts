import { tutorialsDb } from '~/server/utils/jsonDb'

// Tutorial topic detail API - returns topic info with articles list
// GET /api/tutorials/vue-basics?locale=en
export default defineEventHandler(async (event) => {
    const topicSlug = getRouterParam(event, 'topic')
    const query = getQuery(event)
    const locale = (query.locale as string) || 'en'

    if (!topicSlug) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Topic slug is required'
        })
    }

    // Find the topic
    const topic = await tutorialsDb.topics.findBySlug(topicSlug, event)

    if (!topic) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Topic not found'
        })
    }

    // Get all articles for this topic (filtered by locale)
    let articles = await tutorialsDb.articles.findByTopicSlug(topicSlug, event)
    articles = articles.filter(a => a.locale === locale)

    // Return topic with articles (without full content for list view)
    return {
        topic,
        articles: articles.map(article => ({
            slug: article.slug,
            title: article.title,
            order: article.order,
            topicSlug: article.topicSlug,
            locale: article.locale,
            createdAt: article.createdAt,
            updatedAt: article.updatedAt
        })),
        totalArticles: articles.length
    }
})

