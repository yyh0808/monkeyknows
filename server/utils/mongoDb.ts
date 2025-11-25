import { MongoClient, Db, ObjectId } from 'mongodb'

// Section types for structured wiki content
export type SectionType =
    | 'introduction'
    | 'features'
    | 'installation'
    | 'usage'
    | 'api'
    | 'examples'
    | 'troubleshooting'
    | 'faq'
    | 'custom'

export interface Section {
    id: string
    type: SectionType
    title: string
    content: string
    order: number
    required?: boolean
}

export interface Entry {
    _id?: string
    slug: string
    title: string
    category: string
    tags: string[]
    authorId: string
    createdAt: string
    updatedAt: string
    views: number
    sections: Section[]
    latestVersion: number
    // Expanded fields
    language?: string
    type?: string
    license?: string
    stars?: number
    version?: string
    comparison?: string[]
    dependencyTopology?: string[]
    applicableScenarios?: string[]
    reliabilityIndex?: number
    securityRisk?: string
    documentationUrl?: string
    officialWebsiteUrl?: string
    forumUrl?: string
    tutorialVideoUrl?: string
    userProjectReviews?: { user: string; comment: string; rating: number }[]
}

interface Version {
    _id: string
    entry: string
    version: number
    snapshot: any
    editor: string
    changeLog: string
    createdAt: string
}

class MongoContentDb {
    private client: MongoClient
    private db: Db | null = null
    private connected: boolean = false

    constructor(uri: string) {
        this.client = new MongoClient(uri)
    }

    private async connect(): Promise<Db> {
        if (!this.connected) {
            await this.client.connect()
            this.db = this.client.db()
            this.connected = true
        }
        return this.db!
    }

    entries = {
        find: async (predicate: (e: Entry) => boolean): Promise<Entry[]> => {
            const db = await this.connect()
            const entries = await db.collection('entries').find().toArray()
            const mappedEntries = entries.map(e => ({
                ...e,
                _id: e._id.toString()
            })) as Entry[]
            return mappedEntries.filter(predicate)
        },

        findOne: async (predicate: (e: Entry) => boolean): Promise<Entry | null> => {
            const db = await this.connect()
            const entries = await db.collection('entries').find().toArray()
            const mappedEntries = entries.map(e => ({
                ...e,
                _id: e._id.toString()
            })) as Entry[]
            const found = mappedEntries.find(predicate)
            return found || null
        },

        create: async (entry: Partial<Entry>): Promise<Entry> => {
            const db = await this.connect()
            const { _id, ...entryWithoutId } = entry
            const newEntry = {
                ...entryWithoutId,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
            const result = await db.collection('entries').insertOne(newEntry)
            return {
                ...newEntry,
                _id: result.insertedId.toString()
            } as Entry
        },

        update: async (id: string, updates: Partial<Entry>): Promise<Entry | null> => {
            const db = await this.connect()
            const { _id, ...updatesWithoutId } = updates
            const updatedEntry = {
                ...updatesWithoutId,
                updatedAt: new Date().toISOString()
            }
            const result = await db.collection('entries').findOneAndUpdate(
                { _id: new ObjectId(id) },
                { $set: updatedEntry },
                { returnDocument: 'after' }
            )
            return result ? { ...result, _id: result._id.toString() } as Entry : null
        }
    }

    versions = {
        find: async (predicate: (v: Version) => boolean): Promise<Version[]> => {
            const db = await this.connect()
            const versions = await db.collection('versions').find().toArray()
            const mappedVersions = versions.map(v => ({
                ...v,
                _id: v._id.toString()
            })) as Version[]
            return mappedVersions.filter(predicate)
        },

        create: async (version: Partial<Version>): Promise<Version> => {
            const db = await this.connect()
            const { _id, ...versionWithoutId } = version
            const newVersion = {
                ...versionWithoutId,
                createdAt: new Date().toISOString()
            }
            const result = await db.collection('versions').insertOne(newVersion)
            return {
                ...newVersion,
                _id: result.insertedId.toString()
            } as Version
        }
    }

    async close() {
        if (this.connected) {
            await this.client.close()
            this.connected = false
        }
    }
}

export default MongoContentDb
export type { Version }
