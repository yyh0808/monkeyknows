import fs from 'fs'
import path from 'path'

const dbPath = path.resolve(process.cwd(), 'db.json')

const languages = [
    { code: 'fr', prefix: '[FR] ' },
    { code: 'zh', prefix: '[ZH] ' },
    { code: 'ja', prefix: '[JA] ' },
    { code: 'ko', prefix: '[KO] ' },
    { code: 'es', prefix: '[ES] ' },
    { code: 'it', prefix: '[IT] ' },
    { code: 'ru', prefix: '[RU] ' }
]

function seed() {
    console.log('Reading db.json...')
    const data = JSON.parse(fs.readFileSync(dbPath, 'utf-8'))

    if (!data.entries) {
        console.error('No entries found in db.json')
        return
    }

    const originalEntries = data.entries.filter((e: any) => e.locale === 'en')
    console.log(`Found ${originalEntries.length} English entries. Generating translations...`)

    let newEntriesCount = 0

    languages.forEach(lang => {
        originalEntries.forEach((entry: any) => {
            // Check if translation already exists
            const exists = data.entries.find((e: any) => e.slug === entry.slug && e.locale === lang.code)
            if (exists) return

            const newEntry = {
                ...entry,
                locale: lang.code,
                title: lang.prefix + entry.title,
                content: lang.prefix + entry.content,
                excerpt: lang.prefix + (entry.excerpt || '')
            }
            data.entries.push(newEntry)
            newEntriesCount++
        })
    })

    console.log(`Generated ${newEntriesCount} new localized entries.`)

    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2))
    console.log('Seeding complete.')
}

seed()
