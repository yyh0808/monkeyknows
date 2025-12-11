import { tutorialsDb } from '~/server/utils/jsonDb'

// Tutorial article detail API
// GET /api/tutorials/vue-basics/introduction?locale=en
export default defineEventHandler(async (event) => {
    const topicSlug = getRouterParam(event, 'topic')
    const articleSlug = getRouterParam(event, 'slug')
    const query = getQuery(event)
    const locale = (query.locale as string) || 'en'

    if (!topicSlug || !articleSlug) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Topic and article slug are required'
        })
    }

    // Find the topic first
    const topic = await tutorialsDb.topics.findBySlug(topicSlug, event)

    if (!topic) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Topic not found'
        })
    }

    // Find the article
    const article = await tutorialsDb.articles.findByTopicAndSlug(topicSlug, articleSlug, event)

    if (!article || article.locale !== locale) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Article not found'
        })
    }

    // Get all articles for navigation (prev/next)
    let allArticles = await tutorialsDb.articles.findByTopicSlug(topicSlug, event)
    allArticles = allArticles.filter(a => a.locale === locale)

    const currentIndex = allArticles.findIndex(a => a.slug === articleSlug)
    const prevArticle = currentIndex > 0 ? allArticles[currentIndex - 1] : null
    const nextArticle = currentIndex < allArticles.length - 1 ? allArticles[currentIndex + 1] : null

    return {
        topic: {
            slug: topic.slug,
            title: topic.title,
            description: topic.description,
            icon: topic.icon
        },
        article,
        navigation: {
            prev: prevArticle ? {
                slug: prevArticle.slug,
                title: prevArticle.title,
                order: prevArticle.order
            } : null,
            next: nextArticle ? {
                slug: nextArticle.slug,
                title: nextArticle.title,
                order: nextArticle.order
            } : null
        },
        sidebar: allArticles.map(a => ({
            slug: a.slug,
            title: a.title,
            order: a.order,
            isCurrent: a.slug === articleSlug
        }))
    }
})

