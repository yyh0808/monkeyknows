import jwt from 'jsonwebtoken'
import { authDb, getAuthDbFromEvent } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
    let token = getHeader(event, 'Authorization')?.split(' ')[1]

    if (!token) {
        token = getCookie(event, 'access_token') || getCookie(event, 'auth_token')
    }

    if (!token) {
        return { user: null }
    }

    try {
        const config = useRuntimeConfig()
        const decoded = jwt.verify(token, config.jwtSecret) as any

        // Get the appropriate database (D1 or SQLite) via unified adapter
        const db = getAuthDbFromEvent(event)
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
