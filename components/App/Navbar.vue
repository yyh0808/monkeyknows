<script setup lang="ts">
const colorMode = useColorMode()
const { locale, setLocale } = useI18n()
const localePath = useLocalePath()

const isDark = computed({
  get: () => colorMode.value === 'dark',
  set: () => {
    colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
  }
})

const languageItems = computed(() => [[
  { label: 'English (EN)', click: () => setLocale('en') },
  { label: '日本語 (JA)', click: () => setLocale('ja') },
  { label: 'Deutsch (DE)', click: () => setLocale('de') },
  { label: 'Français (FR)', click: () => setLocale('fr') },
  { label: 'Español (ES)', click: () => setLocale('es') },
  { label: '한국어 (KO)', click: () => setLocale('ko') },
  { label: '中文 (ZH)', click: () => setLocale('zh') }
]])
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 backdrop-blur print:hidden">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
      <NuxtLink :to="localePath('/')" class="flex items-center gap-2.5 font-bold text-lg tracking-tight text-zinc-900 dark:text-white">
        <img
          :src="isDark ? '/logo-dark.png' : '/logo-light.png'"
          alt="CityNetPay"
          width="32"
          height="32"
          class="h-8 w-8 rounded-lg object-contain"
        >
        <span class="font-mono">CityNetPay</span>
      </NuxtLink>

      <nav class="hidden md:flex items-center gap-1">
        <NuxtLink :to="localePath('/')">
          <UButton color="gray" variant="ghost" size="sm">{{ $t('nav.compare') }}</UButton>
        </NuxtLink>
        <NuxtLink :to="localePath('/#cities')">
          <UButton color="gray" variant="ghost" size="sm">{{ $t('nav.cities') }}</UButton>
        </NuxtLink>
        <NuxtLink :to="localePath('/roles')">
          <UButton color="gray" variant="ghost" size="sm">Roles</UButton>
        </NuxtLink>
        <NuxtLink to="/companies/">
          <UButton color="gray" variant="ghost" size="sm">Companies</UButton>
        </NuxtLink>
        <NuxtLink :to="localePath('/guides')">
          <UButton color="gray" variant="ghost" size="sm">Guides</UButton>
        </NuxtLink>
        <NuxtLink :to="localePath('/methodology')">
          <UButton color="gray" variant="ghost" size="sm">{{ $t('nav.methodology') }}</UButton>
        </NuxtLink>
        <a href="/llms.txt" target="_blank">
          <UButton color="gray" variant="ghost" size="sm" icon="i-heroicons-cpu-chip">{{ $t('nav.apiMcp') }}</UButton>
        </a>
        <NuxtLink :to="localePath('/about')">
          <UButton color="gray" variant="ghost" size="sm">{{ $t('nav.about') }}</UButton>
        </NuxtLink>
      </nav>

      <div class="flex items-center gap-2">
        <UDropdown :items="languageItems" :popper="{ placement: 'bottom-end' }">
          <UButton color="gray" variant="ghost" size="sm" icon="i-heroicons-language">
            <span class="uppercase text-xs font-mono">{{ locale }}</span>
          </UButton>
        </UDropdown>

        <UButton
          :icon="isDark ? 'i-heroicons-moon-20-solid' : 'i-heroicons-sun-20-solid'"
          color="gray"
          variant="ghost"
          size="sm"
          aria-label="Toggle color theme"
          @click="isDark = !isDark"
        />
      </div>
    </div>
  </header>
</template>
