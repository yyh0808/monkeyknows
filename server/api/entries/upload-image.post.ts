import { defineEventHandler, readMultipartFormData, getHeader, getCookie, createError, readBody } from 'h3'
import { getAuthDbFromEvent } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
    try {
        // 1. Verify authentication (same pattern as entries/index.post.ts)
        let token = getHeader(event, 'Authorization')?.split(' ')[1]

        if (!token) {
            token = getCookie(event, 'access_token') || getCookie(event, 'auth_token')
        }

        if (!token) {
            throw createError({ statusCode: 401, statusMessage: 'Unauthorized: No token provided' })
        }

        const config = useRuntimeConfig()
        let user
        try {
            const jwt = await import('jsonwebtoken')
            const decoded = jwt.default.verify(token, config.jwtSecret) as any

            // Fetch full user to verify authentication
            const db = getAuthDbFromEvent(event)
            user = await db.users.findById(decoded.id)
        } catch (e) {
            throw createError({ statusCode: 401, statusMessage: 'Invalid token' })
        }

        if (!user) {
            throw createError({ statusCode: 401, statusMessage: 'User not found' })
        }

        const userId = user.id

        // 2. Get entry slug and image from form data
        const formData = await readMultipartFormData(event)
        if (!formData) {
            throw createError({ statusCode: 400, statusMessage: 'No form data provided' })
        }

        let entrySlug: string | undefined
        let imageFile: { filename?: string; type?: string; data: Buffer } | undefined

        for (const part of formData) {
            if (part.name === 'entry_slug') {
                entrySlug = part.data.toString('utf-8')
            } else if (part.name === 'image' && part.filename) {
                imageFile = {
                    filename: part.filename,
                    type: part.type,
                    data: part.data
                }
            }
        }

        if (!entrySlug) {
            throw createError({ statusCode: 400, statusMessage: 'entry_slug is required' })
        }
        if (!imageFile || !imageFile.filename) {
            throw createError({ statusCode: 400, statusMessage: 'image file is required' })
        }

        // 3. Generate R2 key with date-based path
        const now = new Date()
        const year = now.getFullYear()
        const month = String(now.getMonth() + 1).padStart(2, '0')
        const day = String(now.getDate()).padStart(2, '0')
        const uuid = crypto.randomUUID()
        const ext = imageFile.filename.split('.').pop() || 'jpg'
        const r2Key = `images/${year}/${month}/${day}/${uuid}.${ext}`

        // 4. Upload to R2
        const r2 = event.context.cloudflare?.env?.IMAGES_BUCKET
        if (!r2) {
            throw createError({ statusCode: 500, statusMessage: 'R2 bucket not configured' })
        }

        await r2.put(r2Key, imageFile.data, {
            httpMetadata: {
                contentType: imageFile.type || 'image/jpeg'
            }
        })

        // 5. Generate public URL
        // TODO: Replace with your actual R2 public domain
        const imageUrl = `https://dev-wiki-file.monkeyknows.wiki/${r2Key}`

        // 6. Store metadata in D1
        const d1 = event.context.cloudflare?.env?.DB

        if (d1) {
            try {
                await d1.prepare(`
          INSERT INTO entry_images (entry_slug, user_id, image_url, r2_key, file_name, file_size, mime_type)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).bind(
                    entrySlug,
                    userId,
                    imageUrl,
                    r2Key,
                    imageFile.filename,
                    imageFile.data.length,
                    imageFile.type || 'image/jpeg'
                ).run()
            } catch (dbError) {
                console.error('[Upload Image] D1 insert error:', dbError)
                // Don't fail the request if D1 logging fails
            }
        }

        // 7. Return image URL
        return {
            success: true,
            imageUrl,
            r2Key,
            fileName: imageFile.filename
        }
    } catch (error: any) {
        console.error('[Upload Image API] Error:', error)
        throw createError({
            statusCode: error.statusCode || 500,
            statusMessage: error.statusMessage || 'Failed to upload image'
        })
    }
})
