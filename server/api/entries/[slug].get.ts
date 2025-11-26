import { getContentDbFromEvent } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
    const slug = getRouterParam(event, 'slug')

    const query = getQuery(event)
    const locale = query.locale as string || 'en'

    try {
        // Get content database with event context for KV access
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
