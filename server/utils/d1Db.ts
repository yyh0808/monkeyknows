import type { User } from './sqliteDb'

interface D1Result<T = unknown> {
    results?: T[]
    success: boolean
    error?: string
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
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            }

            await this.db
                .prepare(`
                    INSERT INTO users (id, username, email, password, role, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                `)
                .bind(
                    newUser.id,
                    newUser.username,
                    newUser.email,
                    newUser.password,
                    newUser.role,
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
                    SET username = ?, email = ?, password = ?, role = ?, updated_at = ?
                    WHERE id = ?
                `)
                .bind(
                    updatedUser.username,
                    updatedUser.email,
                    updatedUser.password,
                    updatedUser.role,
                    updatedUser.updated_at,
                    id
                )
                .run()

            return updatedUser
        }
    }
}

export default D1AuthDb
export type { D1Database }
