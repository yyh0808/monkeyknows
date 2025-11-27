<script setup lang="ts">
const { t } = useI18n()

useHead({
  title: t('about.title'),
  meta: [
    { name: 'description', content: t('about.intro') }
  ]
})
</script>

<template>
  <div class="container mx-auto px-4 py-12 max-w-4xl">
    <div class="space-y-12">
      <!-- Header -->
      <div class="text-center space-y-4">
        <h1 class="text-4xl font-bold font-title text-zinc-900 dark:text-zinc-100">{{ $t('about.title') }}</h1>
        <p class="text-xl text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto">
          {{ $t('about.intro') }}
        </p>
      </div>

      <UDivider />

      <!-- Mission -->
      <section class="space-y-4">
        <h2 class="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <UIcon name="i-heroicons-rocket-launch" class="w-6 h-6 text-primary-500" />
          {{ $t('about.missionTitle') }}
        </h2>
        <p class="text-lg text-zinc-700 dark:text-zinc-300 leading-relaxed">
          {{ $t('about.missionText') }}
        </p>
      </section>

      <!-- Features -->
      <section class="space-y-6">
        <h2 class="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <UIcon name="i-heroicons-sparkles" class="w-6 h-6 text-primary-500" />
          {{ $t('about.featuresTitle') }}
        </h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <UCard v-for="(feature, index) in $tm('about.featuresList')" :key="index" class="h-full">
            <div class="prose dark:prose-invert">
              <Markdown :source="$rt(feature)" />
            </div>
          </UCard>
        </div>
      </section>

      <!-- Tech Stack -->
      <section class="space-y-6">
        <h2 class="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <UIcon name="i-heroicons-code-bracket-square" class="w-6 h-6 text-primary-500" />
          {{ $t('about.techStackTitle') }}
        </h2>
        <p class="text-lg text-zinc-700 dark:text-zinc-300">
          {{ $t('about.techStackText') }}
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <div v-for="(tech, index) in $tm('about.techStackList')" :key="index" 
               class="p-4 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
            <div class="prose dark:prose-invert text-sm">
              <Markdown :source="$rt(tech)" />
            </div>
          </div>
        </div>
      </section>

      <UDivider />

      <!-- Join Us & Contact -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
        <section class="space-y-4">
          <h2 class="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {{ $t('about.joinUsTitle') }}
          </h2>
          <p class="text-zinc-700 dark:text-zinc-300">
            {{ $t('about.joinUsText') }}
          </p>
        </section>

        <section class="space-y-4">
          <h2 class="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {{ $t('about.contactTitle') }}
          </h2>
          <p class="text-zinc-700 dark:text-zinc-300">
            {{ $t('about.contactText') }}
          </p>
          <div class="flex gap-4">
            <UButton to="https://github.com" target="_blank" icon="i-simple-icons-github" color="gray" variant="ghost">
              GitHub
            </UButton>
          </div>
        </section>
      </div>

    </div>
  </div>
</template>

<style scoped>
/* Helper component for rendering markdown snippets */
</style>
