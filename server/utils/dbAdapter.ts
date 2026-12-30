import { resolve } from 'node:path'
import SQLiteAuthDb from './sqliteDb'
import D1AuthDb from './d1Db'
import type { User, RefreshToken, UserPR } from './sqliteDb'
import type { D1Database } from './d1Db'

export interface Entry {
  _id?: string
  slug: string
  title: string
  authorId?: string
  createdAt?: string
  updatedAt?: string
}

export interface AuthDatabase {
  users: {
    findOne: (predicate: (u: User) => boolean) => Promise<User | null>
    findById: (id: string) => Promise<User | null>
    findByEmail?: (email: string) => Promise<User | null>
    findByUsername?: (username: string) => Promise<User | null>
    create: (user: Partial<User>) => Promise<User>
    update: (id: string, updates: Partial<User>) => Promise<User | null>
    updateLastLogin?: (id: string) => Promise<void>
  }
  refreshTokens?: {
    create: (token: Partial<RefreshToken>) => Promise<RefreshToken>
    findByHash: (tokenHash: string) => Promise<(RefreshToken & { user: User }) | null>
    revoke: (tokenHash: string) => Promise<void>
    revokeAllForUser: (userId: string) => Promise<void>
  }
  userPrs?: {
    create: (pr: Partial<UserPR>) => Promise<UserPR>
    findByUserId: (userId: string) => Promise<UserPR[]>
  }
}

let authDbInstance: SQLiteAuthDb | null = null

function getAuthDb(): SQLiteAuthDb {
  if (authDbInstance) return authDbInstance
  const config = useRuntimeConfig()
  const authDbType = config.authDbType || 'sqlite'
  if (authDbType === 'd1') {
    throw new Error('D1 database must be accessed via event context. Use getD1AuthDb(event) instead.')
  }
  const dbPath = config.authDbPath || resolve(process.cwd(), 'auth.db')
  authDbInstance = new SQLiteAuthDb(dbPath)
  return authDbInstance
}

function getD1AuthDb(event: any): D1Database | null {
  if (event?.context?.cloudflare?.env?.DB) {
    return event.context.cloudflare.env.DB as D1Database
  }
  return null
}

function getSafeAuthDb(): SQLiteAuthDb | null {
  try {
    return getAuthDb()
  } catch {
    return null
  }
}

export const authDb = ({
  users: {
    findOne: async (p: (u: User) => boolean) => getSafeAuthDb()?.users.findOne(p) ?? null,
    findById: async (id: string) => getSafeAuthDb()?.users.findById(id) ?? null,
    create: async (u: Partial<User>) => {
      const db = getSafeAuthDb()
      if (!db) throw new Error('Auth DB not available')
      return db.users.create(u)
    },
    update: async (id: string, updates: Partial<User>) => getSafeAuthDb()?.users.update(id, updates) ?? null
  }
}) as unknown as SQLiteAuthDb

function getAuthDbFromEvent(event: any): AuthDatabase {
  const d1 = getD1AuthDb(event)
  if (d1) {
    return new D1AuthDb(d1) as unknown as AuthDatabase
  }
  return authDb
}

export const contentDb = {
  entries: {
    find: async (_predicate?: (e: Entry) => boolean): Promise<Entry[]> => [],
    findOne: async (_predicate?: (e: Entry) => boolean): Promise<Entry | null> => null
  }
}

export function getContentDbFromEvent(_event?: any) {
  return contentDb
}

export type { User, RefreshToken, UserPR }
export { getD1AuthDb, getAuthDb, getSafeAuthDb, getAuthDbFromEvent }
