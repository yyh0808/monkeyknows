import type { User, UserPR } from './authTypes'

interface D1Result<T = unknown> {
    results?: T[]
    success: boolean
    error?: string
    meta?: { changes: number }
}

interface D1Database {
    prepare(query: string): D1PreparedStatement
}

interface D1PreparedStatement {
    bind(...values: any[]): D1PreparedStatement
    first<T = unknown>(): Promise<T | null>
    all<T = unknown>(): Promise<D1Result<T>>
    run(): Promise<D1Result>
}

class D1AuthDb {
    private db: D1Database

    constructor(db: D1Database) {
        this.db = db
    }

    users = {
        findOne: async (predicate: (u: User) => boolean): Promise<User | null> => {
            const result = await this.db.prepare('SELECT * FROM users').all<User>()
            if (!result.success || !result.results) return null
            return result.results.find(predicate) || null
        },

        findById: async (id: string): Promise<User | null> => {
            return await this.db
                .prepare('SELECT * FROM users WHERE id = ?')
                .bind(id)
                .first<User>()
        },

        create: async (user: Partial<User>): Promise<User> => {
            const newUser: User = {
                id: crypto.randomUUID(),
                username: user.username!,
                email: user.email!,
                password: user.password!,
                role: user.role || 'user',
                avatar_url: user.avatar_url || null,
                email_verified: user.email_verified || 0,
                oauth_provider: user.oauth_provider || null,
                oauth_provider_id: user.oauth_provider_id || null,
                last_login_at: null,
                login_count: 0,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            }

            await this.db
                .prepare(`
                    INSERT INTO users (id, username, email, password, role, avatar_url, email_verified, oauth_provider, oauth_provider_id, last_login_at, login_count, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `)
                .bind(
                    newUser.id,
                    newUser.username,
                    newUser.email,
                    newUser.password,
                    newUser.role,
                    newUser.avatar_url,
                    newUser.email_verified,
                    newUser.oauth_provider,
                    newUser.oauth_provider_id,
                    newUser.last_login_at,
                    newUser.login_count,
                    newUser.created_at,
                    newUser.updated_at
                )
                .run()

            return newUser
        },

        update: async (id: string, updates: Partial<User>): Promise<User | null> => {
            const user = await this.users.findById(id)
            if (!user) return null

            const updatedUser = {
                ...user,
                ...updates,
                updated_at: new Date().toISOString()
            }

            await this.db
                .prepare(`
                    UPDATE users 
                    SET username = ?, email = ?, password = ?, role = ?, avatar_url = ?, email_verified = ?, oauth_provider = ?, oauth_provider_id = ?, last_login_at = ?, login_count = ?, updated_at = ?
                    WHERE id = ?
                `)
                .bind(
                    updatedUser.username,
                    updatedUser.email,
                    updatedUser.password,
                    updatedUser.role,
                    updatedUser.avatar_url,
                    updatedUser.email_verified,
                    updatedUser.oauth_provider,
                    updatedUser.oauth_provider_id,
                    updatedUser.last_login_at,
                    updatedUser.login_count,
                    updatedUser.updated_at,
                    id
                )
                .run()

            return updatedUser
        }
    }

    userPrs = {
        create: async (pr: Partial<UserPR>): Promise<UserPR> => {
            const newPR: UserPR = {
                id: crypto.randomUUID(),
                user_id: pr.user_id!,
                pr_number: pr.pr_number!,
                pr_url: pr.pr_url!,
                entry_slug: pr.entry_slug!,
                action_type: pr.action_type!,
                status: pr.status || 'open',
                created_at: new Date().toISOString()
            }

            await this.db
                .prepare(`
                    INSERT INTO user_prs (id, user_id, pr_number, pr_url, entry_slug, action_type, status, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                `)
                .bind(
                    newPR.id,
                    newPR.user_id,
                    newPR.pr_number,
                    newPR.pr_url,
                    newPR.entry_slug,
                    newPR.action_type,
                    newPR.status,
                    newPR.created_at
                )
                .run()

            return newPR
        },

        findByUserId: async (userId: string): Promise<UserPR[]> => {
            const result = await this.db
                .prepare('SELECT * FROM user_prs WHERE user_id = ? ORDER BY created_at DESC')
                .bind(userId)
                .all<UserPR>()

            return result.results || []
        }
    }
}

export default D1AuthDb
export type { D1Database }
