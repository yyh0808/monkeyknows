<script setup lang="ts">
const auth = useAuthStore()

// Use proper error handling to prevent infinite refresh
const { data, pending, error, refresh } = await useFetch('/api/user/profile', {
  // Only fetch if there's a user
  lazy: true,
  server: false,
  // Add error handler to prevent infinite retries
  onResponseError({ response }) {
    console.error('Profile fetch error:', response.status, response.statusText)
  }
})

// Computed property with safe access
const profile = computed(() => {
  if (!data.value) return null
  return data.value as any
})

const tabs = [
  { label: 'profile.myEntries', slot: 'entries' },
  { label: 'profile.myPrs', slot: 'prs' }
]

const columns = [
  { key: 'title', label: 'profile.title' },
  { key: 'views', label: 'profile.views' },
  { key: 'updatedAt', label: 'profile.lastUpdated' },
  { key: 'actions', label: 'profile.actions' }
]

const prColumns = [
  { key: 'entry_slug', label: 'profile.entry' },
  { key: 'pr_number', label: 'profile.prNumber' },
  { key: 'status', label: 'profile.status' },
  { key: 'created_at', label: 'profile.createdAt' },
  { key: 'actions', label: 'profile.link' }
]

async function handleAvatarUpload(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return

  const formData = new FormData()
  formData.append('avatar', file)

  try {
    await $fetch('/api/user/avatar', {
      method: 'POST',
      body: formData
    })
    refresh()
    auth.fetchUser() // Refresh auth store
  } catch (e: any) {
    alert('Failed to upload avatar: ' + e.message)
  }
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString()
}

// Get user initials for avatar
const getUserInitials = (username?: string) => {
  if (!username) return '?'
  return username.charAt(0).toUpperCase()
}
</script>

<template>
  <div class="max-w-6xl mx-auto py-8 px-4">
    <!-- Loading State -->
    <div v-if="pending" class="flex justify-center py-12">
      <UIcon name="i-heroicons-arrow-path" class="animate-spin w-8 h-8" />
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="text-center py-12">
      <UIcon name="i-heroicons-exclamation-triangle" class="w-16 h-16 text-red-500 mx-auto mb-4" />
      <h2 class="text-xl font-medium text-gray-900 dark:text-white">{{ $t('profile.failedToLoad') }}</h2>
      <p class="text-gray-500 mt-2">{{ error.message }}</p>
      <UButton @click="refresh()" color="primary" variant="soft" class="mt-6">{{ $t('profile.tryAgain') }}</UButton>
    </div>

    <!-- Profile Content -->
    <div v-else-if="profile" class="grid grid-cols-1 md:grid-cols-4 gap-8">
      <!-- Sidebar / User Info -->
      <div class="md:col-span-1 space-y-6">
        <div class="text-center">
          <div class="relative inline-block group">
            <UAvatar
              v-if="profile.user.avatar_url"
              :src="profile.user.avatar_url"
              :alt="profile.user.username"
              size="3xl"
              class="mb-4"
            />
            <UAvatar
              v-else
              :alt="profile.user.username"
              size="3xl"
              class="mb-4"
            />
            <label class="absolute bottom-0 right-0 bg-primary-500 rounded-full p-1 cursor-pointer hover:bg-primary-600 transition">
              <UIcon name="i-heroicons-camera" class="w-4 h-4 text-white" />
              <input type="file" class="hidden" accept="image/*" @change="handleAvatarUpload" />
            </label>
          </div>
          <h2 class="text-xl font-bold">{{ profile.user.username }}</h2>
          <p class="text-gray-500">{{ profile.user.email }}</p>
          <UBadge :color="profile.user.role === 'admin' ? 'red' : 'blue'" class="mt-2">
            {{ profile.user.role }}
          </UBadge>
        </div>
        
        <div class="border-t pt-4">
          <p class="text-sm text-gray-500">{{ $t('profile.joined') }}: {{ formatDate(profile.user.created_at) }}</p>
        </div>
      </div>

      <!-- Main Content -->
      <div class="md:col-span-3">
        <UTabs :items="tabs">
          <template #entries="{ item }">
            <div class="mt-4">
              <UTable v-if="profile.entries?.length > 0" :rows="profile.entries" :columns="columns.map(col => ({ ...col, label: $t(col.label) }))">
                <template #title-data="{ row }">
                  <NuxtLink :to="`/wiki/${row.slug}`" class="text-primary-500 hover:underline">
                    {{ row.title }}
                  </NuxtLink>
                </template>
                <template #updatedAt-data="{ row }">
                  {{ formatDate(row.updatedAt) }}
                </template>
                <template #actions-data="{ row }">
                  <UButton :to="`/editor/${row.slug}`" size="xs" variant="ghost" icon="i-heroicons-pencil-square" />
                </template>
              </UTable>
              <div v-else class="text-center py-8 text-gray-500">
                {{ $t('profile.noEntries') }}
              </div>
            </div>
          </template>

          <template #prs="{ item }">
            <div class="mt-4">
              <UTable v-if="profile.prs?.length > 0" :rows="profile.prs" :columns="prColumns.map(col => ({ ...col, label: $t(col.label) }))">
                <template #status-data="{ row }">
                  <UBadge :color="row.status === 'open' ? 'green' : 'gray'">{{ row.status }}</UBadge>
                </template>
                <template #created_at-data="{ row }">
                  {{ formatDate(row.created_at) }}
                </template>
                <template #actions-data="{ row }">
                  <UButton :to="row.pr_url" target="_blank" size="xs" variant="link" icon="i-heroicons-arrow-top-right-on-square">
                    {{ $t('profile.view') }}
                  </UButton>
                </template>
              </UTable>
              <div v-else class="text-center py-8 text-gray-500">
                {{ $t('profile.noPrs') }}
              </div>
            </div>
          </template>
        </UTabs>
      </div>
    </div>

    <!-- No Data State -->
    <div v-else class="text-center py-12">
      <UIcon name="i-heroicons-user" class="w-16 h-16 text-gray-400 mx-auto mb-4" />
      <h2 class="text-xl font-medium text-gray-900 dark:text-white">{{ $t('profile.noData') }}</h2>
      <p class="text-gray-500 mt-2">{{ $t('profile.loginAgain') }}</p>
    </div>
  </div>
</template>
