import { getEntries } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const locale = (query.locale as string) || 'en'
  
  // Get all entries
  const entries = await getEntries(event)
  
  // Filter by locale if entries have locale field (optional)
  let filteredEntries = entries
  if (entries.length > 0 && entries[0].locale) {
    filteredEntries = entries.filter(e => e.locale === locale)
    // Fallback to all entries if no locale match
    if (filteredEntries.length === 0) {
      filteredEntries = entries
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

