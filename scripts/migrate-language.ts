import fs from 'fs'
import path from 'path'

const dbPath = path.resolve(process.cwd(), 'db.json')

function migrate() {
    console.log('Reading db.json...')
    const data = JSON.parse(fs.readFileSync(dbPath, 'utf-8'))

    if (!data.entries) {
        console.error('No entries found in db.json')
        return
    }

    console.log(`Found ${data.entries.length} entries. Migrating to "en"...`)

    let updatedCount = 0
    data.entries = data.entries.map((entry: any) => {
        if (!entry.locale) {
            entry.locale = 'en'
            updatedCount++
        }
        return entry
    })

    console.log(`Updated ${updatedCount} entries.`)

    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2))
    console.log('Migration complete.')
}

migrate()
