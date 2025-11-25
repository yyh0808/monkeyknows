import Database from 'better-sqlite3'
import { resolve } from 'node:path'
import { existsSync, readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

export interface User {
    id: string
    username: string
    email: string
    password: string | null
    role: string
    avatar_url: string | null
    email_verified: number
    oauth_provider: string | null
    oauth_provider_id: string | null
    last_login_at: string | null
    login_count: number
    created_at: string
    updated_at: string
}

export interface RefreshToken {
    id: string
    user_id: string
    token_hash: string
    device_info: string | null
    ip_address: string | null
    expires_at: string
    revoked: number
    created_at: string
    last_used_at: string | null
}

export interface UserPR {
    id: string
    user_id: string
    pr_number: number
    pr_url: string
    entry_slug: string
    action_type: string
    status: string
    created_at: string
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
            // Remove inline comments and split by semicolons
            const cleanedSchema = schema
                .split('\n')
                .map(line => {
                    // Remove inline comments (-- comment)
                    const commentIndex = line.indexOf('--')
                    if (commentIndex !== -1) {
                        return line.substring(0, commentIndex)
                    }
                    return line
                })
                .join('\n')

            const statements = cleanedSchema
                .split(';')
                .map(s => s.trim())
                .filter(s => s.length > 0)

            for (const stmt of statements) {
                try {
                    this.db.exec(stmt)
                } catch (e: any) {
                    // Ignore "table already exists" errors for development
                    if (!e.message?.includes('already exists')) {
                        console.warn('Schema statement warning:', e.message)
                    }
                }
            }
        } else {
            // Fallback schema if file doesn't exist
            this.db.exec(`
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    username TEXT UNIQUE NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password TEXT,
                    role TEXT NOT NULL DEFAULT 'user',
                    avatar_url TEXT,
                    email_verified INTEGER NOT NULL DEFAULT 0,
                    oauth_provider TEXT,
                    oauth_provider_id TEXT,
                    last_login_at TEXT,
                    login_count INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
                CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

                CREATE TABLE IF NOT EXISTS refresh_tokens (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    token_hash TEXT NOT NULL,
                    device_info TEXT,
                    ip_address TEXT,
                    expires_at TEXT NOT NULL,
                    revoked INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    last_used_at TEXT,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                );
                CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);
                CREATE INDEX IF NOT EXISTS idx_refresh_tokens_hash ON refresh_tokens(token_hash);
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

        findByEmail: async (email: string): Promise<User | null> => {
            const stmt = this.db.prepare('SELECT * FROM users WHERE email = ?')
            return (stmt.get(email) as User) || null
        },

        findByUsername: async (username: string): Promise<User | null> => {
            const stmt = this.db.prepare('SELECT * FROM users WHERE username = ?')
            return (stmt.get(username) as User) || null
        },

        create: async (user: Partial<User>): Promise<User> => {
            const newUser: User = {
                id: randomUUID(),
                username: user.username!,
                email: user.email!,
                password: user.password || null,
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

            const stmt = this.db.prepare(`
                INSERT INTO users (id, username, email, password, role, avatar_url, email_verified, oauth_provider, oauth_provider_id, last_login_at, login_count, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `)

            stmt.run(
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
                SET username = ?, email = ?, password = ?, role = ?, avatar_url = ?, email_verified = ?, oauth_provider = ?, oauth_provider_id = ?, last_login_at = ?, login_count = ?, updated_at = ?
                WHERE id = ?
            `)

            stmt.run(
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

            return updatedUser
        },

        updateLastLogin: async (id: string): Promise<void> => {
            const stmt = this.db.prepare(`
                UPDATE users SET last_login_at = ?, login_count = login_count + 1, updated_at = ? WHERE id = ?
            `)
            const now = new Date().toISOString()
            stmt.run(now, now, id)
        }
    }

    refreshTokens = {
        create: async (token: Partial<RefreshToken>): Promise<RefreshToken> => {
            const newToken: RefreshToken = {
                id: randomUUID(),
                user_id: token.user_id!,
                token_hash: token.token_hash!,
                device_info: token.device_info || null,
                ip_address: token.ip_address || null,
                expires_at: token.expires_at!,
                revoked: 0,
                created_at: new Date().toISOString(),
                last_used_at: null
            }

            const stmt = this.db.prepare(`
                INSERT INTO refresh_tokens (id, user_id, token_hash, device_info, ip_address, expires_at, revoked, created_at, last_used_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `)

            stmt.run(
                newToken.id,
                newToken.user_id,
                newToken.token_hash,
                newToken.device_info,
                newToken.ip_address,
                newToken.expires_at,
                newToken.revoked,
                newToken.created_at,
                newToken.last_used_at
            )

            return newToken
        },

        findByHash: async (tokenHash: string): Promise<(RefreshToken & { user: User }) | null> => {
            const stmt = this.db.prepare(`
                SELECT rt.*, u.id as user_id, u.username, u.email, u.role, u.email_verified, u.avatar_url
                FROM refresh_tokens rt
                JOIN users u ON rt.user_id = u.id
                WHERE rt.token_hash = ? AND rt.revoked = 0 AND rt.expires_at > datetime('now')
            `)
            const result = stmt.get(tokenHash) as any
            if (!result) return null

            return {
                ...result,
                user: {
                    id: result.user_id,
                    username: result.username,
                    email: result.email,
                    role: result.role,
                    email_verified: result.email_verified,
                    avatar_url: result.avatar_url
                } as User
            }
        },

        revoke: async (tokenHash: string): Promise<void> => {
            const stmt = this.db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?')
            stmt.run(tokenHash)
        },

        revokeAllForUser: async (userId: string): Promise<void> => {
            const stmt = this.db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?')
            stmt.run(userId)
        }
    }

    userPrs = {
        create: async (pr: Partial<UserPR>): Promise<UserPR> => {
            const newPR: UserPR = {
                id: randomUUID(),
                user_id: pr.user_id!,
                pr_number: pr.pr_number!,
                pr_url: pr.pr_url!,
                entry_slug: pr.entry_slug!,
                action_type: pr.action_type!,
                status: pr.status || 'open',
                created_at: new Date().toISOString()
            }

            const stmt = this.db.prepare(`
                INSERT INTO user_prs (id, user_id, pr_number, pr_url, entry_slug, action_type, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `)

            stmt.run(
                newPR.id,
                newPR.user_id,
                newPR.pr_number,
                newPR.pr_url,
                newPR.entry_slug,
                newPR.action_type,
                newPR.status,
                newPR.created_at
            )

            return newPR
        },

        findByUserId: async (userId: string): Promise<UserPR[]> => {
            const stmt = this.db.prepare('SELECT * FROM user_prs WHERE user_id = ? ORDER BY created_at DESC')
            return stmt.all(userId) as UserPR[]
        }
    }

    close() {
        this.db.close()
    }
}

export default SQLiteAuthDb
