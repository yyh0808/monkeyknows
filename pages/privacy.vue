<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950 py-12">
    <UContainer>
      <div class="max-w-4xl mx-auto">
        <h1 class="text-4xl font-bold text-gray-900 dark:text-white mb-8">Privacy Policy</h1>
        
        <div class="prose prose-gray dark:prose-invert max-w-none">
          <p class="text-lg text-gray-600 dark:text-gray-400 mb-6">
            Last updated: {{ new Date().toLocaleDateString() }}
          </p>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">1. Introduction</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              Welcome to Monkey Knows Wiki. We respect your privacy and are committed to protecting your personal data. This privacy policy will inform you about how we look after your personal data and tell you about your privacy rights.
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">2. Data We Collect</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              We may collect, use, store and transfer different kinds of personal data about you:
            </p>
            <ul class="list-disc list-inside text-gray-600 dark:text-gray-400 mb-4 space-y-2">
              <li><strong>Identity Data:</strong> includes username, email address</li>
              <li><strong>Technical Data:</strong> includes IP address, browser type and version, time zone setting, browser plug-in types and versions, operating system and platform</li>
              <li><strong>Usage Data:</strong> includes information about how you use our website and services</li>
              <li><strong>Content Data:</strong> includes wiki entries, comments, and other content you create</li>
            </ul>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">3. How We Use Your Data</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              We use your personal data for the following purposes:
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
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">4. Data Security</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              We have put in place appropriate security measures to prevent your personal data from being accidentally lost, used or accessed in an unauthorized way, altered or disclosed.
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">5. Data Retention</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              We will only retain your personal data for as long as necessary to fulfill the purposes we collected it for, including for the purposes of satisfying any legal, accounting, or reporting requirements.
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">6. Your Legal Rights</h2>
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
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">7. Cookies</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              We use cookies and similar tracking technologies to track activity on our Service and hold certain information. You can instruct your browser to refuse all cookies or to indicate when a cookie is being sent.
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">8. Changes to This Privacy Policy</h2>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
              We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date.
            </p>
          </section>

          <section class="mb-8">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">9. Contact Us</h2>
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
            ← Back to Home
          </NuxtLink>
        </div>
      </div>
    </UContainer>
  </div>
</template>
