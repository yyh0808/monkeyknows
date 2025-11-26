import { getEntries } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
    const entries = await getEntries()

    // Sort by date desc
    entries.sort((a: any, b: any) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

    const feed = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
    <title>Monkey Knows Wiki</title>
    <description>The developer encyclopedia that even a monkey can understand.</description>
    <link>http://localhost:3000</link>
    <atom:link href="http://localhost:3000/rss.xml" rel="self" type="application/rss+xml" />
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <pubDate>${new Date().toUTCString()}</pubDate>
    <ttl>60</ttl>
    ${entries.map((entry: any) => `
    <item>
        <title><![CDATA[${entry.title}]]></title>
        <description><![CDATA[${entry.excerpt || entry.content?.substring(0, 200) + '...'}]]></description>
        <link>http://localhost:3000/wiki/${entry.slug}</link>
        <guid isPermaLink="true">http://localhost:3000/wiki/${entry.slug}</guid>
        <pubDate>${new Date(entry.updatedAt).toUTCString()}</pubDate>
        <category>${entry.category}</category>
    </item>`).join('')}
</channel>
</rss>`

    setHeader(event, 'Content-Type', 'application/xml')
    return feed
})
