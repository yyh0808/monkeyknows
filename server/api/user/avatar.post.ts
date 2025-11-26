// TODO: Re-enable R2 when Nitro configuration supports AWS SDK in Cloudflare Workers
// import { R2Service } from '~/server/utils/r2'
import { getAuthDbFromEvent } from '~/server/utils/dbAdapter'

export default defineEventHandler(async (event) => {
    const token = getCookie(event, 'auth_token')
    if (!token) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const config = useRuntimeConfig()
    let userId: string

    try {
        const jwt = await import('jsonwebtoken')
        const decoded = jwt.default.verify(token, config.jwtSecret) as any
        userId = decoded.id
    } catch (e) {
        throw createError({ statusCode: 401, statusMessage: 'Invalid token' })
    }

    // TODO: Re-enable R2 avatar upload when AWS SDK is supported in Cloudflare Workers
    throw createError({
        statusCode: 501,
        statusMessage: 'Avatar upload temporarily disabled. R2/AWS SDK not compatible with Cloudflare Workers. Will be re-enabled after Nitro configuration update.'
    })

    /* Original R2 upload code - commented out for Cloudflare Workers compatibility
    
    // Get form data
    const formData = await readMultipartFormData(event)
    if (!formData || formData.length === 0) {
        throw createError({ statusCode: 400, statusMessage: 'No file uploaded' })
    }

    const avatarFile = formData.find(item => item.name === 'avatar')
    if (!avatarFile || !avatarFile.data) {
        throw createError({ statusCode: 400, statusMessage: 'Avatar file is required' })
    }

    // Validate file type and size
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
    const maxSize = 5 * 1024 * 1024 // 5MB

    if (!avatarFile.type || !allowedTypes.includes(avatarFile.type)) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.'
        })
    }

    if (avatarFile.data.length > maxSize) {
        throw createError({ statusCode: 400, statusMessage: 'File too large. Maximum size is 5MB.' })
    }

    try {
        // Initialize R2 service
        const r2 = new R2Service({
            accountId: config.r2AccountId,
            accessKeyId: config.r2AccessKeyId,
            secretAccessKey: config.r2SecretAccessKey,
            bucketName: config.r2BucketName
        })

        // Upload to R2
        const avatarUrl = await r2.uploadAvatar(
            avatarFile.data,
            userId,
            avatarFile.type
        )

        // Update user record in database
        const db = getAuthDbFromEvent(event)
        const user = await db.users.findById(userId)

        if (!user) {
            throw createError({ statusCode: 404, statusMessage: 'User not found' })
        }

        // Delete old avatar from R2 if exists
        if (user.avatar_url && user.avatar_url.includes('r2.dev')) {
            try {
                await r2.deleteAvatar(user.avatar_url)
            } catch (e) {
                console.error('Failed to delete old avatar:', e)
                // Continue even if deletion fails
            }
        }

        // Update user with new avatar URL
        await db.users.update(userId, {
            avatar_url: avatarUrl
        })

        return {
            success: true,
            message: 'Avatar uploaded successfully',
            avatar_url: avatarUrl
        }

    } catch (e: any) {
        console.error('Avatar upload error:', e)
        throw createError({
            statusCode: 500,
            statusMessage: `Failed to upload avatar: ${e.message}`
        })
    }
    */
})
