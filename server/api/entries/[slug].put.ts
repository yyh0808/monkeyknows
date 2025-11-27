import jwt from 'jsonwebtoken'
import { authDb, getContentDbFromEvent, getAuthDbFromEvent } from '~/server/utils/dbAdapter'
import { GitHubService } from '~/server/utils/github'
import { isAdmin } from '~/server/utils/auth'

export default defineEventHandler(async (event) => {
    const slug = getRouterParam(event, 'slug')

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
        const decoded = jwt.verify(token, config.jwtSecret) as any
        // Fetch full user to get latest role using unified adapter
        const db = getAuthDbFromEvent(event)
        user = await db.users.findById(decoded.id)
    } catch (e) {
        throw createError({ statusCode: 401, statusMessage: 'Invalid token' })
    }

    if (!user) {
        throw createError({ statusCode: 401, statusMessage: 'User not found' })
    }

    // Get content database with event context for KV access
    const contentDb = getContentDbFromEvent(event)

    const entry = await contentDb.entries.findOne(e => e.slug === slug)
    if (!entry) {
        throw createError({ statusCode: 404, statusMessage: 'Entry not found' })
    }

    const body = await readBody(event)
    const { title, sections, tags, changeLog, ...otherFields } = body

    // Construct updates
    const updates: any = {}
    if (title) updates.title = title
    if (tags) updates.tags = tags

    // Handle sections - validate if provided
    if (sections) {
        if (!Array.isArray(sections) || sections.length === 0) {
            throw createError({ statusCode: 400, statusMessage: 'Sections must be a non-empty array' })
        }
        updates.sections = sections
    }

    // Merge other fields
    Object.assign(updates, otherFields)

    const newData = {
        ...entry,
        ...updates,
        latestVersion: (entry.latestVersion || 1) + 1
    }

    if (isAdmin(user as any)) {
        // Admin: Direct Update
        const updatedEntry = await contentDb.entries.update(entry._id!, updates)

        await contentDb.versions.create({
            entry: entry._id!,
            version: newData.latestVersion,
            snapshot: JSON.parse(JSON.stringify(updatedEntry)),
            editor: user.id,
            changeLog: changeLog || 'Update'
        })

        return { success: true, entry: updatedEntry, message: 'Entry updated successfully' }
    } else {
        // User: Create GitHub PR (2-step or diff)
        const github = new GitHubService({
            owner: config.githubOwner,
            repo: config.githubRepo,
            token: config.githubToken
        })

        try {
            // We pass the original entry and the new data
            const { pr1, pr2 } = await github.updateEntryPR(
                { username: user.username, email: user.email },
                entry, // Original
                newData // New
            )

            // Log PRs to user_prs table
            const db = getAuthDbFromEvent(event)
            if (db.userPrs) {
                try {
                    // Log baseline PR
                    await db.userPrs.create({
                        user_id: user.id,
                        pr_number: pr1.number,
                        pr_url: pr1.html_url,
                        entry_slug: entry.slug,
                        action_type: 'update-baseline',
                        status: 'closed' // Baseline PR auto-merges
                    })

                    // Log update PR
                    await db.userPrs.create({
                        user_id: user.id,
                        pr_number: pr2.number,
                        pr_url: pr2.html_url,
                        entry_slug: entry.slug,
                        action_type: 'update',
                        status: 'open'
                    })
                } catch (e) {
                    console.error('Failed to log PRs to user_prs table:', e)
                }
            }

            return {
                success: true,
                message: 'Pull Requests created for review',
                pr1Url: pr1.html_url,
                pr2Url: pr2.html_url
            }
        } catch (e: any) {
            throw createError({ statusCode: 500, statusMessage: `Failed to create PR: ${e.message}` })
        }
    }
})
