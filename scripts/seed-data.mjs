#!/usr/bin/env node

/**
 * Seed script to populate test data for local development
 * Uses SQLite (auth.db) and JSON file (db.json)
 * Run with: node scripts/seed-data.mjs
 */

import SQLiteDatabase from 'better-sqlite3'
import bcrypt from 'bcrypt'
import { randomUUID } from 'crypto'
import { resolve } from 'path'
import { existsSync, readFileSync, writeFileSync } from 'fs'

const AUTH_DB_PATH = process.env.AUTH_DB_PATH || resolve(process.cwd(), 'auth.db')
const JSON_DB_PATH = resolve(process.cwd(), 'db.json')

// Test users
const testUsers = [
    {
        username: 'admin',
        email: 'admin@example.com',
        password: 'password',
        role: 'admin'
    },
    {
        username: 'user',
        email: 'user@example.com',
        password: 'password',
        role: 'user'
    }
]

// Sample wiki entries with structured sections
const sampleEntries = [
    {
        slug: 'nuxt',
        title: 'Nuxt.js - Vue.js Framework',
        category: 'Framework',
        tags: ['vue', 'nuxt', 'ssr', 'framework'],
        language: 'JavaScript',
        type: 'Framework',
        license: 'MIT',
        version: '3.8.0',
        documentationUrl: 'https://nuxt.com',
        officialWebsiteUrl: 'https://nuxt.com',
        reliabilityIndex: 9,
        securityRisk: 'Low',
        authorRole: 'admin',
        sections: [
            {
                id: randomUUID(),
                type: 'introduction',
                title: 'Introduction',
                content: '# Nuxt.js\n\nNuxt is an intuitive and extendable way to create type-safe, performant and production-grade full-stack web apps and websites with Vue.js.',
                order: 0,
                required: true
            },
            {
                id: randomUUID(),
                type: 'features',
                title: 'Key Features',
                content: '## Key Features\n\n- 🚀 Server-side rendering\n- ⚡ Hot module replacement\n- 📦 Auto-imports\n- 🎨 Hybrid rendering\n- 🔐 Built-in security',
                order: 1
            }
        ]
    },
    {
        slug: 'typescript',
        title: 'TypeScript Programming Language',
        category: 'Language',
        tags: ['typescript', 'javascript', 'programming-language'],
        language: 'TypeScript',
        type: 'Programming Language',
        license: 'Apache-2.0',
        version: '5.3.0',
        documentationUrl: 'https://www.typescriptlang.org/docs',
        officialWebsiteUrl: 'https://www.typescriptlang.org',
        reliabilityIndex: 10,
        securityRisk: 'Low',
        authorRole: 'admin',
        sections: [
            {
                id: randomUUID(),
                type: 'introduction',
                title: 'What is TypeScript?',
                content: '# TypeScript\n\nTypeScript is a strongly typed programming language that builds on JavaScript, giving you better tooling at any scale.',
                order: 0
            }
        ]
    },
    {
        slug: 'mongodb',
        title: 'MongoDB NoSQL Database',
        category: 'Database',
        tags: ['mongodb', 'nosql', 'database'],
        language: 'JavaScript',
        type: 'Database',
        license: 'SSPL',
        version: '7.0',
        documentationUrl: 'https://www.mongodb.com/docs',
        officialWebsiteUrl: 'https://www.mongodb.com',
        reliabilityIndex: 8,
        securityRisk: 'Medium',
        authorRole: 'admin',
        sections: [
            {
                id: randomUUID(),
                type: 'introduction',
                title: 'MongoDB Overview',
                content: '# MongoDB\n\nMongoDB is a source-available cross-platform document-oriented database program.',
                order: 0
            }
        ]
    },
    {
        slug: 'react',
        title: 'React JavaScript Library',
        category: 'Frontend',
        tags: ['react', 'javascript', 'frontend', 'ui'],
        language: 'JavaScript',
        type: 'Library',
        license: 'MIT',
        version: '18.2.0',
        documentationUrl: 'https://react.dev',
        officialWebsiteUrl: 'https://react.dev',
        reliabilityIndex: 10,
        securityRisk: 'Low',
        authorRole: 'user',
        sections: [
            {
                id: randomUUID(),
                type: 'introduction',
                title: 'What is React?',
                content: '# React\n\nReact is a JavaScript library for building user interfaces. It lets you compose complex UIs from small, isolated pieces of code called "components".',
                order: 0
            }
        ]
    },
    {
        slug: 'docker',
        title: 'Docker Container Platform',
        category: 'DevOps',
        tags: ['docker', 'containers', 'devops'],
        language: 'Go',
        type: 'Platform',
        license: 'Apache-2.0',
        version: '24.0',
        documentationUrl: 'https://docs.docker.com',
        officialWebsiteUrl: 'https://www.docker.com',
        reliabilityIndex: 9,
        securityRisk: 'Medium',
        authorRole: 'user',
        sections: [
            {
                id: randomUUID(),
                type: 'introduction',
                title: 'Docker Overview',
                content: '# Docker\n\nDocker is a platform for developing, shipping, and running applications in containers.',
                order: 0
            }
        ]
    },
    {
        slug: 'postgresql',
        title: 'PostgreSQL Database',
        category: 'Database',
        tags: ['postgresql', 'sql', 'database', 'rdbms'],
        language: 'C',
        type: 'Database',
        license: 'PostgreSQL',
        version: '16.0',
        documentationUrl: 'https://www.postgresql.org/docs',
        officialWebsiteUrl: 'https://www.postgresql.org',
        reliabilityIndex: 10,
        securityRisk: 'Low',
        authorRole: 'admin',
        sections: [
            {
                id: randomUUID(),
                type: 'introduction',
                title: 'PostgreSQL Introduction',
                content: '# PostgreSQL\n\nPostgreSQL is a powerful, open source object-relational database system.',
                order: 0
            }
        ]
    },
    {
        slug: 'vue',
        title: 'Vue.js Framework',
        category: 'Frontend',
        tags: ['vue', 'javascript', 'frontend', 'framework'],
        language: 'JavaScript',
        type: 'Framework',
        license: 'MIT',
        version: '3.4.0',
        documentationUrl: 'https://vuejs.org',
        officialWebsiteUrl: 'https://vuejs.org',
        reliabilityIndex: 10,
        securityRisk: 'Low',
        authorRole: 'user',
        sections: [
            {
                id: randomUUID(),
                type: 'introduction',
                title: 'Vue.js Overview',
                content: '# Vue.js\n\nThe Progressive JavaScript Framework. An approachable, performant and versatile framework for building web user interfaces.',
                order: 0
            }
        ]
    },
    {
        slug: 'python',
        title: 'Python Programming Language',
        category: 'Language',
        tags: ['python', 'programming-language', 'scripting'],
        language: 'Python',
        type: 'Programming Language',
        license: 'PSF',
        version: '3.12.0',
        documentationUrl: 'https://docs.python.org',
        officialWebsiteUrl: 'https://www.python.org',
        reliabilityIndex: 10,
        securityRisk: 'Low',
        authorRole: 'admin',
        sections: [
            {
                id: randomUUID(),
                type: 'introduction',
                title: 'Python Introduction',
                content: '# Python\n\nPython is a high-level, interpreted programming language with dynamic semantics.',
                order: 0
            }
        ]
    },
    {
        slug: 'nextjs',
        title: 'Next.js React Framework',
        category: 'Framework',
        tags: ['nextjs', 'react', 'ssr', 'framework'],
        language: 'JavaScript',
        type: 'Framework',
        license: 'MIT',
        version: '14.0.0',
        documentationUrl: 'https://nextjs.org/docs',
        officialWebsiteUrl: 'https://nextjs.org',
        reliabilityIndex: 9,
        securityRisk: 'Low',
        authorRole: 'user',
        sections: [
            {
                id: randomUUID(),
                type: 'introduction',
                title: 'Next.js Overview',
                content: '# Next.js\n\nNext.js is a React framework that gives you building blocks to create web applications.',
                order: 0
            }
        ]
    },
    {
        slug: 'redis',
        title: 'Redis In-Memory Database',
        category: 'Database',
        tags: ['redis', 'cache', 'database', 'nosql'],
        language: 'C',
        type: 'Database',
        license: 'BSD',
        version: '7.2',
        documentationUrl: 'https://redis.io/docs',
        officialWebsiteUrl: 'https://redis.io',
        reliabilityIndex: 9,
        securityRisk: 'Medium',
        authorRole: 'user',
        sections: [
            {
                id: randomUUID(),
                type: 'introduction',
                title: 'Redis Introduction',
                content: '# Redis\n\nRedis is an open source, in-memory data structure store used as a database, cache, and message broker.',
                order: 0
            }
        ]
    },
    {
        slug: 'tailwindcss',
        title: 'Tailwind CSS Framework',
        category: 'Frontend',
        tags: ['tailwind', 'css', 'frontend', 'styling'],
        language: 'CSS',
        type: 'Framework',
        license: 'MIT',
        version: '3.4.0',
        documentationUrl: 'https://tailwindcss.com/docs',
        officialWebsiteUrl: 'https://tailwindcss.com',
        reliabilityIndex: 9,
        securityRisk: 'Low',
        authorRole: 'admin',
        sections: [
            {
                id: randomUUID(),
                type: 'introduction',
                title: 'Tailwind CSS Overview',
                content: '# Tailwind CSS\n\nA utility-first CSS framework for rapidly building custom user interfaces.',
                order: 0
            }
        ]
    }
]

async function seedAuthDatabase() {
    console.log('📝 Seeding auth database (SQLite)...')
    const db = new SQLiteDatabase(AUTH_DB_PATH)

    try {
        // Create user_prs table if it doesn't exist
        db.prepare(`
            CREATE TABLE IF NOT EXISTS user_prs (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                pr_number INTEGER NOT NULL,
                pr_url TEXT NOT NULL,
                entry_slug TEXT NOT NULL,
                action_type TEXT NOT NULL,
                status TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        `).run()

        // Clear existing data
        db.exec('DELETE FROM user_prs')
        db.exec('DELETE FROM refresh_tokens')
        db.exec('DELETE FROM users')

        const userIds = []

        // Insert test users
        for (const userData of testUsers) {
            const userId = randomUUID()
            userIds.push({ ...userData, id: userId })

            const hashedPassword = await bcrypt.hash(userData.password, 10)

            const stmt = db.prepare(`
                INSERT INTO users (id, username, email, password, role, email_verified, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, 1, ?, ?)
            `)

            const now = new Date().toISOString()
            stmt.run(userId, userData.username, userData.email, hashedPassword, userData.role, now, now)

            console.log(`  ✅ Created user: ${userData.username} (${userData.role})`)
        }

        // Add sample PRs for both users
        const adminId = userIds.find(u => u.username === 'admin')?.id
        const userId = userIds.find(u => u.username === 'user')?.id

        const prStmt = db.prepare(`
            INSERT INTO user_prs (id, user_id, pr_number, pr_url, entry_slug, action_type, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `)

        if (adminId) {
            prStmt.run(
                randomUUID(),
                adminId,
                101,
                'https://github.com/example/wiki-repo/pull/101',
                'mongodb',
                'create',
                'open',
                new Date().toISOString()
            )

            prStmt.run(
                randomUUID(),
                adminId,
                102,
                'https://github.com/example/wiki-repo/pull/102',
                'postgresql',
                'update',
                'open',
                new Date().toISOString()
            )

            console.log(`  ✅ Created 2 sample PRs for admin`)
        }

        if (userId) {
            prStmt.run(
                randomUUID(),
                userId,
                103,
                'https://github.com/example/wiki-repo/pull/103',
                'react',
                'create',
                'open',
                new Date().toISOString()
            )

            prStmt.run(
                randomUUID(),
                userId,
                104,
                'https://github.com/example/wiki-repo/pull/104',
                'docker',
                'update',
                'open',
                new Date().toISOString()
            )

            console.log(`  ✅ Created 2 sample PRs for user`)
        }

        db.close()
        console.log('✅ Auth database seeded successfully\n')

        return userIds
    } catch (e) {
        db.close()
        throw e
    }
}

async function seedContentDatabase(userIds) {
    console.log('📝 Seeding content database (JSON file)...')

    const adminId = userIds.find(u => u.username === 'admin')?.id
    const userId = userIds.find(u => u.username === 'user')?.id
    const now = new Date().toISOString()

    // Initialize or read existing db.json
    let jsonDb = { entries: [], versions: [] }
    if (existsSync(JSON_DB_PATH)) {
        const content = readFileSync(JSON_DB_PATH, 'utf-8')
        jsonDb = JSON.parse(content)
    }

    // Clear existing data
    jsonDb.entries = []
    jsonDb.versions = []

    // Insert sample entries
    for (const entryData of sampleEntries) {
        // Assign author based on authorRole field
        const authorId = entryData.authorRole === 'admin' ? adminId : userId
        const { authorRole, ...entryWithoutRole } = entryData

        const entryId = randomUUID()
        const entry = {
            _id: entryId,
            ...entryWithoutRole,
            authorId: authorId,
            createdAt: now,
            updatedAt: now,
            views: Math.floor(Math.random() * 5000) + 500,
            latestVersion: 1
        }

        jsonDb.entries.push(entry)

        // Create version record
        jsonDb.versions.push({
            _id: randomUUID(),
            entry: entryId,
            version: 1,
            snapshot: entry,
            editor: authorId,
            changeLog: 'Initial creation',
            createdAt: now
        })

        console.log(`  ✅ Created entry: ${entryData.title} (by ${entryData.authorRole})`)
    }

    // Write to db.json
    writeFileSync(JSON_DB_PATH, JSON.stringify(jsonDb, null, 2))
    console.log('✅ Content database seeded successfully\n')
}

async function main() {
    console.log('🌱 Starting database seed...\n')

    try {
        const userIds = await seedAuthDatabase()
        await seedContentDatabase(userIds)

        console.log('🎉 All data seeded successfully!\n')
        console.log('Test Accounts:')
        console.log('  Admin: admin@example.com / password')
        console.log('  User:  user@example.com / password\n')

        process.exit(0)
    } catch (e) {
        console.error('❌ Seed failed:', e)
        process.exit(1)
    }
}

main()
