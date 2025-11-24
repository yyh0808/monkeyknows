import jwt from 'jsonwebtoken'
import { authDb, getD1AuthDb } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
    const token = getCookie(event, 'auth_token')

    if (!token) {
        return { user: null }
    }

    try {
        const config = useRuntimeConfig()
        const decoded = jwt.verify(token, config.jwtSecret) as any

        // Get the appropriate database (D1 for Cloudflare, SQLite for local)
        const db = getD1AuthDb(event) || authDb
        const user = await db.users.findById(decoded.id)

        if (!user) {
            return { user: null }
        }

        return {
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        }
    } catch (error) {
        return { user: null }
    }
})
