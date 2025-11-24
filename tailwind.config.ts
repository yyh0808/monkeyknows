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
    darkMode: 'class',
    theme: {
        extend: {
            // Custom colors using CSS variables for easy global theming
            colors: {
                // Brand colors - change these to update the entire site theme
                brand: {
                    DEFAULT: 'var(--color-brand)',
                    50: 'var(--color-brand-50)',
                    100: 'var(--color-brand-100)',
                    200: 'var(--color-brand-200)',
                    300: 'var(--color-brand-300)',
                    400: 'var(--color-brand-400)',
                    500: 'var(--color-brand-500)',
                    600: 'var(--color-brand-600)',
                    700: 'var(--color-brand-700)',
                    800: 'var(--color-brand-800)',
                    900: 'var(--color-brand-900)',
                    950: 'var(--color-brand-950)',
                },
                // Surface colors for backgrounds
                surface: {
                    DEFAULT: 'var(--color-surface)',
                    secondary: 'var(--color-surface-secondary)',
                    tertiary: 'var(--color-surface-tertiary)',
                },
                // Content/text colors
                content: {
                    DEFAULT: 'var(--color-content)',
                    secondary: 'var(--color-content-secondary)',
                    tertiary: 'var(--color-content-tertiary)',
                },
                // Border colors
                border: {
                    DEFAULT: 'var(--color-border)',
                    secondary: 'var(--color-border-secondary)',
                }
            },
            // Custom font family if needed
            fontFamily: {
                sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
                mono: ['Space Mono', 'ui-monospace', 'monospace'],
                title: ['Space Mono', 'ui-monospace', 'monospace'],
            },
        },
    },
    plugins: [],
} satisfies Config
