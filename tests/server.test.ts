import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { setup, $fetch } from '@nuxt/test-utils'

describe('Server', async () => {
    await setup({
        rootDir: fileURLToPath(new URL('..', import.meta.url)),
    })

    it('renders the index page', async () => {
        const html = await $fetch('/')
        expect(html).toContain('Monkey Knows Wiki')
    })

    it('api search returns empty array for empty query', async () => {
        const res = await $fetch('/api/search?q=')
        expect(res).toEqual([])
    })
})
