import { getEntries } from '~/server/utils/dbAdapter'
import { slugifyCategory, CATEGORY_META_MAP } from '~/constants/categories'
import { shouldUseWorkerApi, fetchFromWorker } from '~/server/utils/workerApi'

export default defineEventHandler(async (event) => {
    // 优先使用 Worker API（从 MongoDB 获取数据）
    if (shouldUseWorkerApi()) {
        try {
            const categories = await fetchFromWorker<Array<{
                slug: string
                name: string
                count: number
            }>>('/api/categories')
            return categories
        } catch (error) {
            console.error('[API categories] Worker API error:', error)
            // 回退到 KV
        }
    }

    // 回退到 KV 存储
    const entries = await getEntries(event)
    const stats = new Map<string, { slug: string; name: string; count: number }>()

    for (const entry of entries) {
        const categoryName = entry.category || 'General'
        const slug = slugifyCategory(categoryName)
        const displayName = CATEGORY_META_MAP[slug]?.name || categoryName

        if (stats.has(slug)) {
            stats.get(slug)!.count += 1
        } else {
            stats.set(slug, {
                slug,
                name: displayName,
                count: 1
            })
        }
    }

    return Array.from(stats.values()).sort((a, b) => b.count - a.count)
})
