<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950 py-12">
    <UContainer>
      <div class="max-w-4xl mx-auto">
        <h1 class="text-4xl font-bold text-gray-900 dark:text-white mb-8">{{ $t('privacy.title') }}</h1>
        
        <div class="prose prose-gray dark:prose-invert max-w-none">
          <p class="text-lg text-gray-600 dark:text-gray-400 mb-6">
            {{ $t('privacy.lastUpdated') }}: {{ new Date().toLocaleDateString() }}
          </p>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('privacy.intro') }}</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              {{ $t('privacy.introText') }}
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('privacy.dataCollect') }}</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              {{ $t('privacy.dataCollectText') }}
            </p>
            <ul class="list-disc list-inside text-gray-600 dark:text-gray-400 mb-4 space-y-2">
              <li><strong>{{ $t('privacy.identityData') }}:</strong> includes username, email address</li>
              <li><strong>{{ $t('privacy.technicalData') }}:</strong> includes IP address, browser type and version, time zone setting, browser plug-in types and versions, operating system and platform</li>
              <li><strong>{{ $t('privacy.usageData') }}:</strong> includes information about how you use our website and services</li>
              <li><strong>{{ $t('privacy.contentData') }}:</strong> includes wiki entries, comments, and other content you create</li>
            </ul>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('privacy.useData') }}</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              {{ $t('privacy.useDataText') }}
            </p>
            <ul class="list-disc list-inside text-gray-600 dark:text-gray-400 mb-4 space-y-2">
              <li>To provide and maintain our Service</li>
              <li>To notify you about changes to our Service</li>
              <li>To allow you to participate in interactive features</li>
              <li>To provide customer support</li>
              <li>To gather analysis or valuable information to improve our Service</li>
              <li>To monitor the usage of our Service</li>
              <li>To detect, prevent and address technical issues</li>
            </ul>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('privacy.dataSecurity') }}</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              We have put in place appropriate security measures to prevent your personal data from being accidentally lost, used or accessed in an unauthorized way, altered or disclosed.
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('privacy.dataRetention') }}</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              We will only retain your personal data for as long as necessary to fulfill the purposes we collected it for, including for the purposes of satisfying any legal, accounting, or reporting requirements.
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('privacy.legalRights') }}</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              Under certain circumstances, you have rights under data protection laws in relation to your personal data, including the right to:
            </p>
            <ul class="list-disc list-inside text-gray-600 dark:text-gray-400 mb-4 space-y-2">
              <li>Request access to your personal data</li>
              <li>Request correction of your personal data</li>
              <li>Request erasure of your personal data</li>
              <li>Object to processing of your personal data</li>
              <li>Request restriction of processing your personal data</li>
              <li>Request transfer of your personal data</li>
              <li>Right to withdraw consent</li>
            </ul>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('privacy.cookies') }}</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              We use cookies and similar tracking technologies to track activity on our Service and hold certain information. You can instruct your browser to refuse all cookies or to indicate when a cookie is being sent.
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('privacy.changes') }}</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date.
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">{{ $t('privacy.contact') }}</h2>
            <p class="text-gray-600 dark:text-gray-400">
              If you have any questions about this Privacy Policy, please contact us at: 
              <a href="mailto:privacy@monkeyknowswiki.com" class="text-primary-600 dark:text-primary-400 hover:underline">
                privacy@monkeyknowswiki.com
              </a>
            </p>
          </section>
        </div>

        <div class="mt-12 pt-8 border-t border-gray-200 dark:border-gray-800">
          <NuxtLink to="/" class="text-primary-600 dark:text-primary-400 hover:underline">
            ← {{ $t('privacy.backToHome') }}
          </NuxtLink>
        </div>
      </div>
    </UContainer>
  </div>
</template>
