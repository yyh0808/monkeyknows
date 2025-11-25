import { getAuthDb } from '~/server/utils/dbAdapter'
import bcrypt from 'bcryptjs'

export default defineNitroPlugin(async (nitroApp) => {
    const db = getAuthDb()
    if (!db) return

    // Check if users exist
    const adminUser = await db.users.findOne(u => u.email === 'admin@example.com')

    if (!adminUser) {
        console.log('Seeding database with test accounts...')
        const hashedPassword = await bcrypt.hash('password', 10)

        // Create Admin
        await db.users.create({
            username: 'admin',
            email: 'admin@example.com',
            password: hashedPassword,
            role: 'admin',
            email_verified: 1
        })
        console.log('Created admin user: admin@example.com / password')

        // Create Regular User
        await db.users.create({
            username: 'user',
            email: 'user@example.com',
            password: hashedPassword,
            role: 'user',
            email_verified: 1
        })
        console.log('Created regular user: user@example.com / password')
    }
})
