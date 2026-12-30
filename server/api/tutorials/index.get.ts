import { tutorialsDb } from '~/server/utils/jsonDb'
import { shouldUseWorkerApi, fetchFromWorker } from '~/server/utils/workerApi'

// Tutorial topics list API
// GET /api/tutorials?locale=en&tag=Frontend
export default defineEventHandler(async (event) => {
    const query = getQuery(event)
    const locale = (query.locale as string) || 'en'
    const tag = query.tag as string | undefined

    // 优先使用 Worker API（从 MongoDB 获取数据）
    if (shouldUseWorkerApi()) {
        try {
            console.log('[API tutorials] Using Worker API:', getWorkerApiUrl())
            const result = await fetchFromWorker<{
                topics: any[]
                tags: string[]
                total: number
            }>('/api/tutorials', {
                params: { locale, tag }
            })
            console.log('[API tutorials] Worker API success, topics:', result.topics.length)
            return result
        } catch (error) {
            console.error('[API tutorials] Worker API error:', error)
            console.log('[API tutorials] Falling back to KV storage')
            // 回退到 KV
        }
    } else {
        console.log('[API tutorials] Worker API not configured, using KV storage')
    }

    // 回退到 KV 存储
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
