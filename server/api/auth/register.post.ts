import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import { authDb, getD1AuthDb } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
    const body = await readBody(event)
    const { username, email, password } = body

    if (!username || !email || !password) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Missing required fields'
        })
    }

    // Get the appropriate database (D1 for Cloudflare, SQLite for local)
    const db = getD1AuthDb(event) || authDb

    const existingUser = await db.users.findOne(u => u.email === email || u.username === username)
    if (existingUser) {
        throw createError({
            statusCode: 409,
            statusMessage: 'User already exists'
        })
    }

    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(password, salt)

    const user = await db.users.create({
        username,
        email,
        password: hashedPassword,
        role: 'user'
    })

    // Auto login after register
    const config = useRuntimeConfig()
    const token = jwt.sign({ id: user.id, role: user.role }, config.jwtSecret, { expiresIn: '7d' })

    setCookie(event, 'auth_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 7, // 7 days
        path: '/'
    })

    return {
        user: {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role
        }
    }
})
