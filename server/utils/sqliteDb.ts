import Database from 'better-sqlite3'
import { resolve } from 'node:path'
import { existsSync, readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

interface User {
    id: string
    username: string
    email: string
    password: string
    role: string
    created_at: string
    updated_at: string
}

class SQLiteAuthDb {
    private db: Database.Database

    constructor(dbPath: string) {
        this.db = new Database(dbPath)
        this.initializeSchema()
    }

    private initializeSchema() {
        const schemaPath = resolve(process.cwd(), 'server/db/schema.sql')
        if (existsSync(schemaPath)) {
            const schema = readFileSync(schemaPath, 'utf-8')
            this.db.exec(schema)
        } else {
            // Fallback schema if file doesn't exist
            this.db.exec(`
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    username TEXT UNIQUE NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password TEXT NOT NULL,
                    role TEXT NOT NULL DEFAULT 'user',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
                CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
            `)
        }
    }

    users = {
        findOne: async (predicate: (u: User) => boolean): Promise<User | null> => {
            const stmt = this.db.prepare('SELECT * FROM users')
            const users = stmt.all() as User[]
            return users.find(predicate) || null
        },

        findById: async (id: string): Promise<User | null> => {
            const stmt = this.db.prepare('SELECT * FROM users WHERE id = ?')
            return (stmt.get(id) as User) || null
        },

        create: async (user: Partial<User>): Promise<User> => {
            const newUser: User = {
                id: randomUUID(),
                username: user.username!,
                email: user.email!,
                password: user.password!,
                role: user.role || 'user',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            }

            const stmt = this.db.prepare(`
                INSERT INTO users (id, username, email, password, role, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `)

            stmt.run(
                newUser.id,
                newUser.username,
                newUser.email,
                newUser.password,
                newUser.role,
                newUser.created_at,
                newUser.updated_at
            )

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

            const stmt = this.db.prepare(`
                UPDATE users 
                SET username = ?, email = ?, password = ?, role = ?, updated_at = ?
                WHERE id = ?
            `)

            stmt.run(
                updatedUser.username,
                updatedUser.email,
                updatedUser.password,
                updatedUser.role,
                updatedUser.updated_at,
                id
            )

            return updatedUser
        }
    }

    close() {
        this.db.close()
    }
}

export default SQLiteAuthDb
export type { User }
