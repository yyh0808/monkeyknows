export default defineAppConfig({
  ui: {
    primary: 'emerald',
    gray: 'zinc',
    button: {
      default: {
        color: 'gray',
        variant: 'solid'
      }
    },
    card: {
      background: 'bg-white dark:bg-zinc-900',
      ring: 'ring-1 ring-zinc-200 dark:ring-zinc-800',
      divide: 'divide-zinc-200 dark:divide-zinc-800'
    },
    notification: {
      background: 'bg-white dark:bg-zinc-900'
    }
  }
})
