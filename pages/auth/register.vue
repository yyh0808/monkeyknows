<script setup lang="ts">
const auth = useAuthStore()
const form = reactive({
  username: '',
  email: '',
  password: ''
})
const loading = ref(false)

async function onSubmit() {
  loading.value = true
  try {
    await auth.register(form)
    navigateTo('/')
  } catch (error: any) {
    alert(error.statusMessage || 'Registration failed')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-900">
    <UCard class="w-full max-w-md">
      <template #header>
        <h1 class="text-xl font-bold">Register</h1>
      </template>

      <form @submit.prevent="onSubmit" class="space-y-4">
        <UFormGroup label="Username" name="username">
          <UInput v-model="form.username" required />
        </UFormGroup>

        <UFormGroup label="Email" name="email">
          <UInput v-model="form.email" type="email" required />
        </UFormGroup>

        <UFormGroup label="Password" name="password">
          <UInput v-model="form.password" type="password" required />
        </UFormGroup>

        <UButton type="submit" block :loading="loading">Register</UButton>
      </form>

      <template #footer>
        <p class="text-sm text-center">
          Already have an account? <NuxtLink to="/auth/login" class="text-primary hover:underline">Login</NuxtLink>
        </p>
      </template>
    </UCard>
  </div>
</template>
