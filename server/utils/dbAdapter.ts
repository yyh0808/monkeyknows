import D1AuthDb from './d1Db'
import type { User, RefreshToken, UserPR } from './authTypes'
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

function getD1AuthDb(event: any): D1Database | null {
  if (event?.context?.cloudflare?.env?.DB) {
    return event.context.cloudflare.env.DB as D1Database
  }
  return null
}

const noopAuthDb: AuthDatabase = {
  users: {
    findOne: async () => null,
    findById: async () => null,
    create: async () => { throw new Error('Auth DB (Cloudflare D1) is not configured in this environment') },
    update: async () => null
  }
}

export const authDb = noopAuthDb

function getAuthDbFromEvent(event: any): AuthDatabase {
  const d1 = getD1AuthDb(event)
  if (d1) {
    return new D1AuthDb(d1) as unknown as AuthDatabase
  }
  return noopAuthDb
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

export function getSafeAuthDb(): AuthDatabase | null {
  return null
}

export function getAuthDb(): AuthDatabase {
  return noopAuthDb
}

export type { User, RefreshToken, UserPR }
export { getD1AuthDb, getAuthDbFromEvent }
