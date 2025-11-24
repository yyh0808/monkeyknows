<script setup lang="ts">
const auth = useAuthStore()
const form = reactive({
  email: '',
  password: ''
})
const loading = ref(false)

async function onSubmit() {
  loading.value = true
  try {
    await auth.login(form)
    navigateTo('/')
  } catch (error: any) {
    alert(error.statusMessage || 'Login failed')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-900">
    <UCard class="w-full max-w-md">
      <template #header>
        <h1 class="text-xl font-bold">Login</h1>
      </template>

      <form @submit.prevent="onSubmit" class="space-y-4">
        <UFormGroup label="Email" name="email">
          <UInput v-model="form.email" type="email" required />
        </UFormGroup>

        <UFormGroup label="Password" name="password">
          <UInput v-model="form.password" type="password" required />
        </UFormGroup>

        <UButton type="submit" block :loading="loading">Login</UButton>
      </form>

      <template #footer>
        <p class="text-sm text-center">
          Don't have an account? <NuxtLink to="/auth/register" class="text-primary hover:underline">Register</NuxtLink>
        </p>
      </template>
    </UCard>
  </div>
</template>
