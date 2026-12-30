import { getEntries } from '~/server/utils/dbAdapter'
import { tutorialsDb } from '~/server/utils/jsonDb'
import { shouldUseWorkerApi, fetchFromWorker } from '~/server/utils/workerApi'

export default defineEventHandler(async (event) => {
    const query = getQuery(event)
    const q = query.q as string
    const category = query.category as string
    const tag = query.tag as string
    const locale = query.locale as string || 'en'
    // type: 'all' | 'wiki' | 'tutorial'
    const type = (query.type as string) || 'all'

    const results: any[] = []

    // Search wiki entries (if type is 'all' or 'wiki')
    if (type === 'all' || type === 'wiki') {
        // 优先使用 Worker API（从 MongoDB 获取数据）
        if (shouldUseWorkerApi()) {
            try {
                const wikiResults = await fetchFromWorker<any[]>('/api/entries/search', {
                    params: { q, category, tag, locale }
                })
                // Worker 返回的已经是处理好的搜索结果格式
                wikiResults.forEach((entry: any) => {
                    results.push({
                        ...entry,
                        type: 'wiki',
                        url: `/wiki/${entry.slug}`
                    })
                })
            } catch (error) {
                console.error('[API search] Worker API error:', error)
            }
        } else {
            // 回退到 KV 存储
            const allEntries = await getEntries(event)
            let wikiResults = allEntries

            if (q) {
                const lowerQ = q.toLowerCase()
                wikiResults = wikiResults.filter((entry: any) => {
                    const title = entry.title?.toLowerCase() || ''
                    const rawContent = entry.content || entry.sections?.map((s: any) => s.content).join(' ') || ''
                    const content = rawContent.toLowerCase()
                    const tags = entry.tags || []
                    return title.includes(lowerQ) || content.includes(lowerQ) || tags.some((t: string) => t.toLowerCase().includes(lowerQ))
                })
            }

            if (category) {
                const normalizedCategory = category.toLowerCase()
                wikiResults = wikiResults.filter((entry: any) => entry.category?.toLowerCase() === normalizedCategory)
            }

            if (tag) {
                const normalizedTag = tag.toLowerCase()
                wikiResults = wikiResults.filter((entry: any) => entry.tags?.some((t: string) => t.toLowerCase() === normalizedTag))
            }

            // Filter by locale
            wikiResults = wikiResults.filter((entry: any) => (entry.locale || 'en') === locale)

            // Map wiki entries to search results
            wikiResults.forEach((entry: any) => {
                let plainText = ''
                if (entry.excerpt) {
                    plainText = entry.excerpt
                } else {
                    const content = entry.content || entry.sections?.map((s: any) => s.content).join(' ') || ''
                    plainText = content.replace(/[#*`\n]/g, ' ').replace(/\s+/g, ' ').trim()
                }

                results.push({
                    slug: entry.slug,
                    title: entry.title,
                    excerpt: plainText.substring(0, 150) + (plainText.length > 150 ? '...' : ''),
                    author: entry.authorId,
                    date: new Date(entry.updatedAt).toLocaleDateString(),
                    updatedAt: entry.updatedAt,
                    tags: entry.tags,
                    category: entry.category,
                    type: 'wiki',
                    url: `/wiki/${entry.slug}`
                })
            })
        }
    }

    // Search tutorial articles (if type is 'all' or 'tutorial')
    if (type === 'all' || type === 'tutorial') {
        // TODO: 未来可以添加 Worker API 支持 tutorials 搜索
        let tutorialArticles = await tutorialsDb.articles.findAll(event)

        // Filter by locale
        tutorialArticles = tutorialArticles.filter(a => a.locale === locale)

        if (q) {
            const lowerQ = q.toLowerCase()
            tutorialArticles = tutorialArticles.filter(article => {
                const title = article.title?.toLowerCase() || ''
                const content = article.content?.toLowerCase() || ''
                return title.includes(lowerQ) || content.includes(lowerQ)
            })
        }

        // Get topic info for each article
        const topics = await tutorialsDb.topics.findAll(event)
        const topicMap = new Map(topics.map(t => [t.slug, t]))

        // Map tutorial articles to search results
        tutorialArticles.forEach(article => {
            const topic = topicMap.get(article.topicSlug)
            const plainText = article.content.replace(/[#*`\n]/g, ' ').replace(/\s+/g, ' ').trim()

            results.push({
                slug: article.slug,
                title: article.title,
                excerpt: plainText.substring(0, 150) + (plainText.length > 150 ? '...' : ''),
                author: null,
                date: new Date(article.updatedAt).toLocaleDateString(),
                updatedAt: article.updatedAt,
                tags: topic?.tags || [],
                category: topic?.title || 'Tutorial',
                type: 'tutorial',
                url: `/tutorials/${article.topicSlug}/${article.order}-${article.slug}`,
                topicSlug: article.topicSlug,
                topicTitle: topic?.title
            })
        })
    }

    // Sort all results by date desc
    results.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

    return results
})
