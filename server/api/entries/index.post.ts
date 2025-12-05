import { authDb, getContentDbFromEvent, getD1AuthDb, getAuthDbFromEvent } from '~/server/utils/dbAdapter'
import { GitHubService } from '~/server/utils/github'
import { isAdmin } from '~/server/utils/auth'
import { generateSlug } from '~/server/utils/slug'

export default defineEventHandler(async (event) => {
    // Try to get token from header first (Bearer token), then cookies
    let token = getHeader(event, 'Authorization')?.split(' ')[1]

    if (!token) {
        token = getCookie(event, 'access_token') || getCookie(event, 'auth_token')
    }

    if (!token) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const config = useRuntimeConfig()
    let user
    try {
        const jwt = await import('jsonwebtoken')
        const decoded = jwt.default.verify(token, config.jwtSecret) as any

        // Fetch full user to get latest role using unified adapter
        const db = getAuthDbFromEvent(event)
        user = await db.users.findById(decoded.id)
    } catch (e) {
        throw createError({ statusCode: 401, statusMessage: 'Invalid token' })
    }

    if (!user) {
        throw createError({ statusCode: 401, statusMessage: 'User not found' })
    }

    const body = await readBody(event)
    const { title, sections, tags, ...otherFields } = body

    if (!title) {
        throw createError({ statusCode: 400, statusMessage: 'Title is required' })
    }

    if (!sections || !Array.isArray(sections) || sections.length === 0) {
        throw createError({ statusCode: 400, statusMessage: 'At least one section is required' })
    }

    const slug = body.slug || generateSlug(title)

    // Get content database with event context for KV access
    const contentDb = getContentDbFromEvent(event)

    // Check if slug exists
    const existing = await contentDb.entries.findOne(e => e.slug === slug)
    if (existing) {
        throw createError({ statusCode: 409, statusMessage: 'Entry with this slug already exists' })
    }

    const entryData = {
        slug,
        title,
        sections,
        tags,
        authorId: user.id,
        category: otherFields.category || 'General',
        views: 0,
        latestVersion: 1,
        ...otherFields
    }

    if (isAdmin(user as any)) {
        // Admin: Direct Insert
        const entry = await contentDb.entries.create(entryData)

        await contentDb.versions.create({
            entry: entry._id,
            version: 1,
            snapshot: JSON.parse(JSON.stringify(entry)),
            editor: user.id,
            changeLog: 'Initial creation'
        })

        return { success: true, entry, message: 'Entry created successfully' }
    } else {
        // User: Create GitHub PR
        const github = new GitHubService({
            owner: config.githubRepoOwner,
            repo: config.githubRepoName,
            token: config.githubPat
        })

        try {
            const pr = await github.createEntryPR({ username: user.username, email: user.email }, entryData)

            // Log PR to user_prs table
            const db = getAuthDbFromEvent(event)
            if (db.userPrs) {
                try {
                    await db.userPrs.create({
                        user_id: user.id,
                        pr_number: pr.number,
                        pr_url: pr.html_url,
                        entry_slug: slug,
                        action_type: 'create',
                        status: 'open'
                    })
                } catch (e) {
                    console.error('Failed to log PR to user_prs table:', e)
                    // Don't fail the request if logging fails
                }
            }

            return { success: true, prUrl: pr.html_url, message: 'Pull Request created for review' }
        } catch (e: any) {
            console.error('Failed to create PR:', e)
            console.error('GitHub Config Check:', {
                owner: config.githubRepoOwner,
                repo: config.githubRepoName,
                hasToken: !!config.githubPat,
                tokenLength: config.githubPat?.length
            })
            throw createError({
                statusCode: 500,
                statusMessage: `Failed to create PR: ${e.message || 'Unknown error'}`
            })
        }
    }
})
