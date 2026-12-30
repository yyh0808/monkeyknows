import { getEntries } from '~/server/utils/dbAdapter'
import { shouldUseWorkerApi, fetchFromWorker } from '~/server/utils/workerApi'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const locale = (query.locale as string) || 'en'
  
  let filteredEntries: any[] = []
  
  // 优先使用 Worker API（从 MongoDB 获取数据）
  if (shouldUseWorkerApi()) {
    try {
      const entries = await fetchFromWorker<any[]>('/api/entries', {
        params: { locale }
      })
      filteredEntries = entries
    } catch (error) {
      console.error('[API random] Worker API error:', error)
      // 回退到 KV
    }
  }
  
  // 回退到 KV 存储
  if (filteredEntries.length === 0) {
    const entries = await getEntries(event)
    
    // Filter by locale if entries have locale field (optional)
    filteredEntries = entries
    if (entries.length > 0 && entries[0].locale) {
      filteredEntries = entries.filter(e => e.locale === locale)
      // Fallback to all entries if no locale match
      if (filteredEntries.length === 0) {
        filteredEntries = entries
      }
    }
  }
  
  if (filteredEntries.length === 0) {
    throw createError({
      statusCode: 404,
      message: 'No entries found'
    })
  }
  
  // Select a random entry
  const randomIndex = Math.floor(Math.random() * filteredEntries.length)
  const randomEntry = filteredEntries[randomIndex]
  
  return {
    slug: randomEntry.slug,
    title: randomEntry.title,
    url: `/wiki/${randomEntry.slug}`
  }
})
