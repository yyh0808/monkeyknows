import { getContentDbFromEvent } from '~/server/utils/dbAdapter'
import { shouldUseWorkerApi, fetchFromWorker } from '~/server/utils/workerApi'

export default defineEventHandler(async (event) => {
    const slug = getRouterParam(event, 'slug')

    const query = getQuery(event)
    const locale = query.locale as string || 'en'

    try {
        // 优先使用 Worker API（从 MongoDB 获取数据）
        if (shouldUseWorkerApi()) {
            const entry = await fetchFromWorker<any>(`/api/entries/${slug}`, {
                params: { locale }
            })
            return entry
        }

        // 回退到 KV 存储
        const contentDb = getContentDbFromEvent(event)
        
        // Find entry by slug (locale matching is optional for now)
        const entry = await contentDb.entries.findOne(e => e.slug === slug)

        if (!entry) {
            throw createError({ statusCode: 404, statusMessage: 'Entry not found' })
        }

        // Return entry directly - author info is already in authorId field
        return entry
    } catch (error: any) {
        console.error('[API entries/slug] Error:', error?.message || error)
        
        if (error?.statusCode) {
            throw error
        }
        
        throw createError({ 
            statusCode: 500, 
            statusMessage: 'Failed to fetch entry: ' + (error?.message || 'Unknown error')
        })
    }
})
