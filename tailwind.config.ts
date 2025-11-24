import type { Config } from 'tailwindcss'

export default {
    content: [
        './components/**/*.{js,vue,ts}',
        './layouts/**/*.vue',
        './pages/**/*.vue',
        './plugins/**/*.{js,ts}',
        './app.vue',
        './error.vue',
        // Include Nuxt UI components
        './node_modules/@nuxt/ui/dist/**/*.{js,vue,ts,mjs}',
    ],
    theme: {
        extend: {},
    },
    plugins: [],
} satisfies Config
