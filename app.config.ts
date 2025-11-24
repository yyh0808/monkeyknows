export default defineAppConfig({
    ui: {
        // Primary color - used for buttons, links, focus states
        // Options: red, orange, amber, yellow, lime, green, emerald, teal,
        //          cyan, sky, blue, indigo, violet, purple, fuchsia, pink, rose
        // For grayscale theme, use 'zinc' or 'neutral' or 'slate'
        primary: 'zinc',

        // Gray color - used for backgrounds, borders, text
        // Options: slate, gray, zinc, neutral, stone
        gray: 'zinc',

        // Component-specific customizations for consistent dark theme
        button: {
            default: {
                color: 'gray',
                variant: 'solid'
            },
            color: {
                primary: {
                    solid: 'bg-zinc-800 hover:bg-zinc-700 text-white dark:bg-zinc-200 dark:hover:bg-zinc-300 dark:text-zinc-900',
                    outline: 'ring-zinc-800 text-zinc-800 hover:bg-zinc-100 dark:ring-zinc-200 dark:text-zinc-200 dark:hover:bg-zinc-800'
                }
            }
        },

        // Card styling
        card: {
            background: 'bg-white dark:bg-zinc-900',
            ring: 'ring-1 ring-zinc-200 dark:ring-zinc-800',
            divide: 'divide-zinc-200 dark:divide-zinc-800'
        },

        // Input styling
        input: {
            color: {
                gray: {
                    outline: 'ring-zinc-300 dark:ring-zinc-700 focus:ring-zinc-500 dark:focus:ring-zinc-400'
                }
            }
        },

        // Notification/Alert styling
        notification: {
            background: 'bg-white dark:bg-zinc-900'
        },

        // Badge styling
        badge: {
            color: {
                primary: {
                    solid: 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900'
                }
            }
        }
    }
})
