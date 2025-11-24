<script setup>
// Preload Space Mono fonts for immediate availability
useHead({
  link: [
    {
      rel: 'preload',
      href: '/fonts/SpaceMono-Regular.ttf',
      as: 'font',
      type: 'font/ttf',
      crossorigin: 'anonymous'
    },
    {
      rel: 'preload',
      href: '/fonts/SpaceMono-Bold.ttf',
      as: 'font',
      type: 'font/ttf',
      crossorigin: 'anonymous'
    },
    {
      rel: 'preload',
      href: '/fonts/SpaceMono-Italic.ttf',
      as: 'font',
      type: 'font/ttf',
      crossorigin: 'anonymous'
    },
    {
      rel: 'preload',
      href: '/fonts/SpaceMono-BoldItalic.ttf',
      as: 'font',
      type: 'font/ttf',
      crossorigin: 'anonymous'
    }
  ]
})
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <AppNavbar />
    <main class="flex-1">
      <slot />
    </main>
    <AppFooter />
  </div>
</template>
