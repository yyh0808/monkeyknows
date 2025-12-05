import { Octokit } from '@octokit/rest'

// Types for GitHub Service
export interface GitHubConfig {
    owner: string
    repo: string
    token: string
}

export interface PREntryData {
    slug: string
    title: string
    sections?: any[]
    [key: string]: any
}

export class GitHubService {
    private octokit: Octokit
    private owner: string
    private repo: string

    constructor(config: GitHubConfig) {
        this.octokit = new Octokit({ auth: config.token })
        this.owner = config.owner
        this.repo = config.repo
    }

    /**
     * Create a PR for a new entry
     */
    async createEntryPR(user: { username: string; email: string }, entryData: PREntryData) {
        const branchName = `entry/new/${entryData.slug}-${Date.now()}`
        const filePath = `entries/${entryData.slug}.json`
        const content = JSON.stringify(entryData, null, 2)
        const message = `feat: Create new entry "${entryData.title}" by ${user.username}`

        console.log(`[GitHub] Starting PR creation for ${entryData.slug}`)
        console.log(`[GitHub] Repo: ${this.owner}/${this.repo}`)

        // 1. Get default branch
        const { data: repoData } = await this.octokit.repos.get({
            owner: this.owner,
            repo: this.repo
        })
        const baseBranch = repoData.default_branch

        // 2. Get ref of default branch
        const { data: refData } = await this.octokit.git.getRef({
            owner: this.owner,
            repo: this.repo,
            ref: `heads/${baseBranch}`
        })
        const baseSha = refData.object.sha

        // 3. Create new branch
        await this.octokit.git.createRef({
            owner: this.owner,
            repo: this.repo,
            ref: `refs/heads/${branchName}`,
            sha: baseSha
        })

        // 4. Create/Update file in new branch
        await this.octokit.repos.createOrUpdateFileContents({
            owner: this.owner,
            repo: this.repo,
            path: filePath,
            message: message,
            content: Buffer.from(content).toString('base64'),
            branch: branchName,
            committer: {
                name: user.username,
                email: user.email
            },
            author: {
                name: user.username,
                email: user.email
            }
        })

        // 5. Create PR
        const { data: pr } = await this.octokit.pulls.create({
            owner: this.owner,
            repo: this.repo,
            title: `[New Entry] ${entryData.title}`,
            head: branchName,
            base: baseBranch,
            body: `New wiki entry created by ${user.username}.\n\nSlug: ${entryData.slug}`
        })

        // 6. Add labels to PR
        try {
            await this.octokit.issues.addLabels({
                owner: this.owner,
                repo: this.repo,
                issue_number: pr.number,
                labels: ['type:new-entry', 'status:pending']
            })
        } catch (e) {
            console.error('Failed to add labels to PR:', e)
            // Don't fail the entire operation if labeling fails
        }

        return pr
    }

    /**
     * Trigger GitHub Actions workflow dispatch
     * Used to create PR via GitHub Actions for user entries
     */
    async triggerWorkflowDispatch(workflowId: string, ref: string, inputs: Record<string, any>) {
        try {
            const { data } = await this.octokit.actions.createWorkflowDispatch({
                owner: this.owner,
                repo: this.repo,
                workflow_id: workflowId,
                ref: ref,
                inputs: inputs
            })

            return {
                status: 204,
                data: data,
                message: 'Workflow dispatch triggered successfully'
            }
        } catch (error: any) {
            console.error('Failed to trigger workflow dispatch:', error)
            throw new Error(`GitHub API error: ${error.message}`)
        }
    }

    /**
     * Create a PR for updating an entry (Two-step PR logic)
     * 
     * NOTE: This method is currently NOT IN SCOPE for the simplified workflow.
     * Only entry creation is supported in the current implementation.
     * This code is kept for future reference but should not be used.
     */
    /* async updateEntryPR(user: { username: string; email: string }, originalData: PREntryData, newData: PREntryData) {
        const slug = originalData.slug
        const filePath = `entries/${slug}.json`
        const branchName = `entry/update/${slug}-${Date.now()}`

        // 1. Get default branch
        const { data: repoData } = await this.octokit.repos.get({
            owner: this.owner,
            repo: this.repo
        })
        const baseBranch = repoData.default_branch

        // 2. Check if file exists in default branch
        let fileSha: string | undefined
        try {
            const { data: fileData } = await this.octokit.repos.getContent({
                owner: this.owner,
                repo: this.repo,
                path: filePath,
                ref: baseBranch
            })
            if (!Array.isArray(fileData)) {
                fileSha = fileData.sha
            }
        } catch (e) {
            // File doesn't exist
        }

        // If file doesn't exist, we should probably create it first in the base branch or a separate "base" PR?
        // The requirement "Create 2 PRs" suggests we want to show the diff.
        // If we create a branch from base, and the file isn't there, and we add it, the diff is "whole file new".
        // If we want to show "diff from original DB state", we need the "original DB state" to be the base.

        // Strategy:
        // 1. Create a "base" branch from default branch.
        // 2. Commit "originalData" to this "base" branch (if different from what's in repo).
        // 3. Create a "feature" branch from "base" branch.
        // 4. Commit "newData" to "feature" branch.
        // 5. Create PR from "feature" to "base" (to show diff) OR "feature" to "default" (but then we need to merge base first?).

        // Simplified interpretation:
        // The goal is visualization.
        // We will create a branch.
        // We will commit the "Original" state first (if it differs or file missing).
        // Then commit the "New" state.
        // Actually, if we commit original then new in same branch, the PR will show the net change if the file didn't exist? No.

        // Let's stick to a standard flow for now but ensure the file exists.
        // If the user insists on 2 PRs, I will implement:
        // PR 1: "Baseline for [slug]" - adds/updates file to match `originalData`.
        // PR 2: "Update [slug]" - updates file to `newData`.

        // Let's try to do it in one PR but ensure the base is correct?
        // No, the user explicitly asked for 2 PRs for visualization.

        // PR 1: Baseline
        const baselineBranch = `entry/baseline/${slug}-${Date.now()}`

        // Get base SHA
        const { data: refData } = await this.octokit.git.getRef({
            owner: this.owner,
            repo: this.repo,
            ref: `heads/${baseBranch}`
        })
        const baseSha = refData.object.sha

        // Create baseline branch
        await this.octokit.git.createRef({
            owner: this.owner,
            repo: this.repo,
            ref: `refs/heads/${baselineBranch}`,
            sha: baseSha
        })

        // Commit original data to baseline branch
        await this.octokit.repos.createOrUpdateFileContents({
            owner: this.owner,
            repo: this.repo,
            path: filePath,
            message: `chore: Baseline for ${slug}`,
            content: Buffer.from(JSON.stringify(originalData, null, 2)).toString('base64'),
            branch: baselineBranch,
            committer: { name: 'System', email: 'bot@example.com' }, // System commit
            author: { name: 'System', email: 'bot@example.com' }
        })

        // Create PR 1 (Baseline) - Auto merge ideally?
        // For now just create it.
        const { data: pr1 } = await this.octokit.pulls.create({
            owner: this.owner,
            repo: this.repo,
            title: `[Baseline] ${originalData.title}`,
            head: baselineBranch,
            base: baseBranch,
            body: `Establishing baseline for ${slug} to enable diff view.`
        })

        // Add labels to baseline PR
        try {
            await this.octokit.issues.addLabels({
                owner: this.owner,
                repo: this.repo,
                issue_number: pr1.number,
                labels: ['status:baseline']
            })
        } catch (e) {
            console.error('Failed to add labels to baseline PR:', e)
        }

        // Auto-approve and merge baseline PR
        try {
            await this.octokit.pulls.merge({
                owner: this.owner,
                repo: this.repo,
                pull_number: pr1.number,
                commit_title: `Merge baseline for ${slug}`,
                merge_method: 'squash'
            })
        } catch (e) {
            console.warn('Failed to auto-merge baseline PR:', e)
        }

        // PR 2: Changes
        // Create feature branch FROM baseline branch
        // Wait, if we branch from baseline, and PR 1 is not merged, PR 2 targetting baseBranch will include baseline commits.
        // If PR 2 targets baselineBranch, then we see the diff!
        // This seems to be the best way to show diff: PR 2 targets PR 1's branch.

        const featureBranch = `entry/update/${slug}-${Date.now()}`

        // Get baseline branch SHA (newest)
        const { data: baselineRef } = await this.octokit.git.getRef({
            owner: this.owner,
            repo: this.repo,
            ref: `heads/${baselineBranch}`
        })

        await this.octokit.git.createRef({
            owner: this.owner,
            repo: this.repo,
            ref: `refs/heads/${featureBranch}`,
            sha: baselineRef.object.sha
        })

        // Commit new data
        await this.octokit.repos.createOrUpdateFileContents({
            owner: this.owner,
            repo: this.repo,
            path: filePath,
            message: `feat: Update ${slug}`,
            content: Buffer.from(JSON.stringify(newData, null, 2)).toString('base64'),
            branch: featureBranch,
            committer: { name: user.username, email: user.email },
            author: { name: user.username, email: user.email }
        })

        // Create PR 2 - now targets main branch since baseline is merged
        const { data: pr2 } = await this.octokit.pulls.create({
            owner: this.owner,
            repo: this.repo,
            title: `[Update] ${newData.title}`,
            head: featureBranch,
            base: baseBranch, // Target main branch
            body: `Update request by ${user.username}.\n\nSlug: ${slug}\n\nBaseline PR: #${pr1.number}`
        })

        // Add labels to update PR
        try {
            await this.octokit.issues.addLabels({
                owner: this.owner,
                repo: this.repo,
                issue_number: pr2.number,
                labels: ['type:update-entry', 'status:pending']
            })
        } catch (e) {
            console.error('Failed to add labels to update PR:', e)
        }

        return { pr1, pr2 }
    } */
}
