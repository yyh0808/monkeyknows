<template>
  <footer class="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 mt-auto">
    <UContainer class="py-12">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        <!-- Brand Column -->
        <div class="md:col-span-1">
          <div class="flex items-center gap-2 mb-4">
            <UIcon name="i-heroicons-book-open" class="w-8 h-8 text-primary" />
            <span class="text-lg font-bold font-title">{{ $t('nav.home') }}</span>
          </div>
          <p class="text-sm text-gray-600 dark:text-gray-400">
            {{ $t('footer.tagline') }}
          </p>
        </div>

        <!-- Quick Links -->
        <div>
          <h3 class="font-bold text-gray-900 dark:text-white mb-4 font-title">{{ $t('footer.quickLinks') }}</h3>
          <ul class="space-y-2">
            <li>
              <NuxtLink to="/categories" class="text-sm text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('nav.categories') }}
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/tags" class="text-sm text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.browseTags') }}
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/search" class="text-sm text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.searchWiki') }}
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/editor" class="text-sm text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('nav.createEntry') }}
              </NuxtLink>
            </li>
          </ul>
        </div>

        <!-- Resources -->
        <div>
          <h3 class="font-bold text-gray-900 dark:text-white mb-4 font-title">{{ $t('footer.resources') }}</h3>
          <ul class="space-y-2">
            <li>
              <a href="#" class="text-sm text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.documentation') }}
              </a>
            </li>
            <li>
              <a href="#" class="text-sm text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.apiReference') }}
              </a>
            </li>
            <li>
              <a href="#" class="text-sm text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.community') }}
              </a>
            </li>
            <li>
              <a href="#" class="text-sm text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                GitHub
              </a>
            </li>
          </ul>
        </div>

        <!-- Legal -->
        <div>
          <h3 class="font-bold text-gray-900 dark:text-white mb-4 font-title">{{ $t('footer.legal') }}</h3>
          <ul class="space-y-2">
            <li>
              <NuxtLink to="/terms" class="text-sm text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.terms') }}
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/privacy" class="text-sm text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.privacy') }}
              </NuxtLink>
            </li>
            <li>
              <a href="#" class="text-sm text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.cookie') }}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <!-- Bottom Bar -->
      <div class="pt-8 border-t border-gray-200 dark:border-gray-800 flex flex-col sm:flex-row justify-between items-center gap-4">
        <p class="text-sm text-gray-600 dark:text-gray-400">
          © {{ new Date().getFullYear() }} Monkey Knows Wiki. {{ $t('footer.rights') }}
        </p>
        <div class="flex gap-4">
          <a href="/rss.xml" target="_blank" class="text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400" title="RSS Feed">
            <UIcon name="i-heroicons-rss" class="w-5 h-5" />
          </a>
          <a href="#" class="text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
            <UIcon name="i-heroicons-envelope" class="w-5 h-5" />
          </a>
          <a href="#" class="text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
            <UIcon name="i-lucide-github" class="w-5 h-5" />
          </a>
          <a href="#" class="text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
            <UIcon name="i-lucide-twitter" class="w-5 h-5" />
          </a>
        </div>
      </div>
    </UContainer>
  </footer>
</template>
