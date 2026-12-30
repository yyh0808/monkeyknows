<script setup lang="ts">
// Hero banner for tutorials list page
</script>

<template>
  <div class="relative py-10 sm:py-14 overflow-hidden bg-gradient-to-br from-primary-50 to-primary-100 dark:from-gray-800 dark:to-gray-900">
    <!-- Background decoration -->
    <div class="absolute inset-0 -z-10 transform-gpu overflow-hidden blur-3xl" aria-hidden="true">
      <div 
        class="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-primary-300 to-primary-500 opacity-20 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]" 
        style="clip-path: polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)" 
      />
    </div>

    <UContainer class="text-center relative z-10">
      <div class="flex justify-center mb-4">
        <UIcon name="i-heroicons-academic-cap" class="w-12 h-12 text-primary-500" />
      </div>
      <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-3 font-title">
        {{ $t('tutorials.heroTitle') }}
      </h1>
      <p class="text-sm sm:text-base leading-6 text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
        {{ $t('tutorials.heroSubtitle') }}
      </p>
    </UContainer>
  </div>
</template>


