import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT_DIR = fileURLToPath(new URL('../..', import.meta.url))
const DEFAULT_DB_PATH = resolve(ROOT_DIR, 'db.json')
const CUSTOM_DB_PATH = process.env.DB_JSON_PATH
    ? resolve(process.cwd(), process.env.DB_JSON_PATH)
    : null
const DB_PATH = CUSTOM_DB_PATH || DEFAULT_DB_PATH

interface DB {
    users: any[]
    entries: any[]
    versions: any[]
}

function initDb(): DB {
    if (!existsSync(DB_PATH)) {
        const initialDb: DB = { users: [], entries: [], versions: [] }
        writeFileSync(DB_PATH, JSON.stringify(initialDb, null, 2))
        return initialDb
    }
    return JSON.parse(readFileSync(DB_PATH, 'utf-8'))
}

export const db = {
    read: (): DB => initDb(),
    write: (data: DB) => writeFileSync(DB_PATH, JSON.stringify(data, null, 2)),

    // Helpers
    users: {
        find: (predicate: (u: any) => boolean) => initDb().users.filter(predicate),
        findOne: (predicate: (u: any) => boolean) => initDb().users.find(predicate),
        create: (user: any) => {
            const data = initDb()
            user._id = crypto.randomUUID()
            user.createdAt = new Date().toISOString()
            user.updatedAt = new Date().toISOString()
            data.users.push(user)
            db.write(data)
            return user
        },
        findById: (id: string) => initDb().users.find((u: any) => u._id === id)
    },
    entries: {
        find: (predicate: (e: any) => boolean) => initDb().entries.filter(predicate),
        findOne: (predicate: (e: any) => boolean) => initDb().entries.find(predicate),
        create: (entry: any) => {
            const data = initDb()
            entry._id = crypto.randomUUID()
            entry.createdAt = new Date().toISOString()
            entry.updatedAt = new Date().toISOString()
            data.entries.push(entry)
            db.write(data)
            return entry
        },
        update: (id: string, updates: any) => {
            const data = initDb()
            const index = data.entries.findIndex((e: any) => e._id === id)
            if (index !== -1) {
                data.entries[index] = { ...data.entries[index], ...updates, updatedAt: new Date().toISOString() }
                db.write(data)
                return data.entries[index]
            }
            return null
        }
    },
    versions: {
        find: (predicate: (v: any) => boolean) => initDb().versions.filter(predicate),
        create: (version: any) => {
            const data = initDb()
            version._id = crypto.randomUUID()
            version.createdAt = new Date().toISOString()
            data.versions.push(version)
            db.write(data)
            return version
        }
    }
}
