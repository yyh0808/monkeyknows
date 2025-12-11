<template>
  <footer class="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 mt-auto">
    <UContainer class="py-12">
      <div class="grid grid-cols-1 md:grid-cols-5 gap-8 mb-8">
        <!-- Brand Column -->
        <div class="md:col-span-1">
          <div class="flex items-center gap-2 mb-4">
            <img :src="$colorMode.value === 'dark' ? '/monkey-knows-nav-dark.png' : '/monkey-knows-nav.png'" alt="Monkey Knows" class="h-8 w-auto" />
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
              <NuxtLink to="/tutorials" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('nav.tutorials') }}
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/categories" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('nav.categories') }}
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/tags" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.browseTags') }}
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/search" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.searchWiki') }}
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/editor" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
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
              <NuxtLink to="/about" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('about.title') }}
              </NuxtLink>
            </li>
            <li>
              <a href="#" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.documentation') }}
              </a>
            </li>
            <li>
              <a href="#" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.apiReference') }}
              </a>
            </li>
            <li>
              <a href="#" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.community') }}
              </a>
            </li>
          </ul>
        </div>

        <!-- Friend Zone -->
        <div>
          <h3 class="font-bold text-gray-900 dark:text-white mb-4 font-title">{{ $t('friends.title') }}</h3>
          <ul class="space-y-2 mb-2">
            <li>
              <a href="https://graphock.com" target="_blank" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                Graphock
              </a>
            </li>
            <li>
              <a href="https://moeicons.com" target="_blank" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                MoeIcons
              </a>
            </li>
            <li>
              <a href="https://memejpg.com" target="_blank" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                MemeJPG
              </a>
            </li>
            <li>
              <a href="https://poy8.com" target="_blank" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                Poy8
              </a>
            </li>
          </ul>
          <NuxtLink to="/friends" class="inline-flex items-center gap-1 text-xs text-primary-500 hover:text-primary-600 font-medium">
            {{ $t('home.viewAll') }}
            <UIcon name="i-heroicons-arrow-right" class="w-3 h-3" />
          </NuxtLink>
        </div>

        <!-- Legal -->
        <div>
          <h3 class="font-bold text-gray-900 dark:text-white mb-4 font-title">{{ $t('footer.legal') }}</h3>
          <ul class="space-y-2">
            <li>
              <NuxtLink to="/terms" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.terms') }}
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/privacy" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
                {{ $t('footer.privacy') }}
              </NuxtLink>
            </li>
            <li>
              <a href="#" class="text-xs text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400">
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
          <NuxtLink to="/contact" class="text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400" :title="$t('contact.title')">
            <UIcon name="i-heroicons-envelope" class="w-5 h-5" />
          </NuxtLink>
          <a href="https://github.com/monkeyknows" target="_blank" class="text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400" title="GitHub">
            <UIcon name="i-lucide-github" class="w-5 h-5" />
          </a>
          <a href="https://twitter.com/monkeyknows" target="_blank" class="text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400" title="Twitter">
            <UIcon name="i-lucide-twitter" class="w-5 h-5" />
          </a>
        </div>
      </div>
    </UContainer>
  </footer>
</template>
