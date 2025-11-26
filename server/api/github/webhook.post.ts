import { contentDb, getAuthDbFromEvent } from '~/server/utils/dbAdapter'

/**
 * GitHub Webhook endpoint
 * Receives notifications from GitHub Actions after PRs are merged
 */
export default defineEventHandler(async (event) => {
    const config = useRuntimeConfig()

    // Verify webhook secret
    const webhookSecret = getHeader(event, 'x-github-webhook-secret')
    if (webhookSecret !== config.githubWebhookSecret) {
        throw createError({ statusCode: 401, statusMessage: 'Invalid webhook secret' })
    }

    const body = await readBody(event)
    const { pr_number, pr_url, action, merged_by, entry_data, merged_at } = body

    console.log(`[Webhook] Processing PR #${pr_number} - Action: ${action}`)

    try {
        if (action === 'create') {
            // Create new entry in MongoDB
            const entry = await contentDb.entries.create({
                ...entry_data,
                createdAt: merged_at || new Date().toISOString(),
                updatedAt: merged_at || new Date().toISOString()
            })

            console.log(`[Webhook] Created entry: ${entry.slug}`)

            // Create version record
            await contentDb.versions.create({
                entry: entry._id,
                version: 1,
                snapshot: JSON.parse(JSON.stringify(entry)),
                editor: entry_data.authorId,
                changeLog: 'Initial creation via PR merge'
            })

            // Update PR status in user_prs table
            const db = getAuthDbFromEvent(event)
            if (db.userPrs) {
                try {
                    // Find and update the PR record
                    const prs = await db.userPrs.findByUserId(entry_data.authorId)
                    const pr = prs.find(p => p.pr_number === pr_number)
                    if (pr) {
                        // Note: We don't have an update method in userPrs interface
                        // We would need to add it, or just create a new record
                        // For now, we'll create a merged record
                        console.log(`[Webhook] PR #${pr_number} merged, entry created`)
                    }
                } catch (e) {
                    console.error('[Webhook] Failed to update PR status:', e)
                }
            }

            return {
                success: true,
                message: 'Entry created successfully',
                entry: { slug: entry.slug, _id: entry._id }
            }

        } else if (action === 'update') {
            // Update existing entry in MongoDB
            const existingEntry = await contentDb.entries.findOne(e => e.slug === entry_data.slug)

            if (!existingEntry) {
                throw createError({ statusCode: 404, statusMessage: 'Entry not found' })
            }

            const updatedEntry = await contentDb.entries.update(existingEntry._id!, {
                ...entry_data,
                updatedAt: merged_at || new Date().toISOString(),
                latestVersion: (existingEntry.latestVersion || 1) + 1
            })

            if (!updatedEntry) {
                throw createError({ statusCode: 500, statusMessage: 'Failed to update entry' })
            }

            console.log(`[Webhook] Updated entry: ${entry_data.slug}`)

            // Create version record
            await contentDb.versions.create({
                entry: existingEntry._id,
                version: (existingEntry.latestVersion || 1) + 1,
                snapshot: JSON.parse(JSON.stringify(updatedEntry)),
                editor: entry_data.authorId || existingEntry.authorId,
                changeLog: 'Update via PR merge'
            })

            return {
                success: true,
                message: 'Entry updated successfully',
                entry: { slug: updatedEntry.slug, _id: updatedEntry._id }
            }

        } else {
            throw createError({ statusCode: 400, statusMessage: `Unknown action: ${action}` })
        }

    } catch (e: any) {
        console.error('[Webhook] Error processing PR:', e)
        throw createError({
            statusCode: 500,
            statusMessage: `Failed to process PR: ${e.message}`
        })
    }
})
