<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950 py-12">
    <UContainer>
      <div class="max-w-4xl mx-auto">
        <h1 class="text-4xl font-bold text-gray-900 dark:text-white mb-8">{{ $t('terms.title') }}</h1>
        
        <div class="prose prose-gray dark:prose-invert max-w-none">
          <p class="text-lg text-gray-600 dark:text-gray-400 mb-6">
            {{ $t('terms.lastUpdated') }}: {{ new Date().toLocaleDateString() }}
          </p>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('terms.acceptance') }}</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              {{ $t('terms.acceptanceText') }}
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('terms.license') }}</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              Permission is granted to temporarily access the materials (information or software) on Monkey Knows Wiki for personal, non-commercial transitory viewing only.
            </p>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              This is the grant of a license, not a transfer of title, and under this license you may not:
            </p>
            <ul class="list-disc list-inside text-gray-600 dark:text-gray-400 mb-4 space-y-2">
              <li>Modify or copy the materials</li>
              <li>Use the materials for any commercial purpose or for any public display</li>
              <li>Attempt to reverse engineer any software contained on the Service</li>
              <li>Remove any copyright or other proprietary notations from the materials</li>
            </ul>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('terms.userContent') }}</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              Users may post, upload, or otherwise contribute content to the Service. You retain all rights to your content, but by posting content you grant us a worldwide, non-exclusive, royalty-free license to use, reproduce, and display such content.
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('terms.disclaimer') }}</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              The materials on Monkey Knows Wiki are provided on an 'as is' basis. Monkey Knows Wiki makes no warranties, expressed or implied, and hereby disclaims and negates all other warranties including, without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property or other violation of rights.
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('terms.limitations') }}</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              In no event shall Monkey Knows Wiki or its suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use the materials on Monkey Knows Wiki.
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('terms.revisions') }}</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              Monkey Knows Wiki may revise these terms of service at any time without notice. By using this Service you are agreeing to be bound by the then current version of these terms of service.
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('terms.contact') }}</h2>
            <p class="text-gray-600 dark:text-gray-400">
              If you have any questions about these Terms, please contact us at: 
              <a href="mailto:legal@monkeyknowswiki.com" class="text-primary-600 dark:text-primary-400 hover:underline">
                legal@monkeyknowswiki.com
              </a>
            </p>
          </section>
        </div>

        <div class="mt-12 pt-8 border-t border-gray-200 dark:border-gray-800">
          <NuxtLink to="/" class="text-primary-600 dark:text-primary-400 hover:underline">
            ← {{ $t('terms.backToHome') }}
          </NuxtLink>
        </div>
      </div>
    </UContainer>
  </div>
</template>
