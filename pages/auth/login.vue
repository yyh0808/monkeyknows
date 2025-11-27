<script setup lang="ts">
const auth = useAuthStore()
const form = reactive({
  email: '',
  password: ''
})
const loading = ref(false)
const turnstileVerified = ref(false)
const turnstileToken = ref('')
const turnstileRef = ref<{ reset: () => void } | null>(null)
const error = ref('')

function onTurnstileSuccess(token: string) {
  turnstileVerified.value = true
  turnstileToken.value = token
}

function onTurnstileFail() {
  turnstileVerified.value = false
  turnstileToken.value = ''
}

async function onSubmit() {
  // In development mode, allow submission without turnstile if not configured
  const isDev = process.env.NODE_ENV !== 'production'
  if (!isDev && !turnstileVerified.value) {
    error.value = 'Please complete the verification'
    return
  }

  error.value = ''
  loading.value = true

  try {
    await auth.login({
      ...form,
      turnstileToken: turnstileToken.value
    })
    navigateTo('/')
  } catch (e: any) {
    error.value = e.statusMessage || e.message || 'Login failed'
    // Reset turnstile on error
    turnstileRef.value?.reset()
    turnstileVerified.value = false
    turnstileToken.value = ''
  } finally {
    loading.value = false
  }
}

function loginWithGitHub() {
  window.location.href = '/api/auth/oauth/github?redirect=/'
}

function loginWithGoogle() {
  window.location.href = '/api/auth/oauth/google?redirect=/'
}
</script>

<template>
  <div class="flex items-center justify-center min-h-screen bg-zinc-50 dark:bg-zinc-950 px-4">
    <UCard class="w-full max-w-md shadow-subtle">
      <template #header>
        <h1 class="text-xl font-bold text-center text-zinc-900 dark:text-zinc-100 font-title">{{ $t('auth.login') }}</h1>
      </template>

      <!-- OAuth Buttons (Disabled) -->
      <!--
      <div class="space-y-3 mb-6">
        <UButton
          block
          color="gray"
          variant="outline"
          size="lg"
          @click="loginWithGitHub"
        >
          <template #leading>
            <UIcon name="i-simple-icons-github" class="w-5 h-5" />
          </template>
          {{ $t('auth.continueWithGithub') }}
        </UButton>

        <UButton
          block
          color="gray"
          variant="outline"
          size="lg"
          @click="loginWithGoogle"
        >
          <template #leading>
            <UIcon name="i-simple-icons-google" class="w-5 h-5" />
          </template>
          {{ $t('auth.continueWithGoogle') }}
        </UButton>
      </div>
      -->

      <!-- Divider (Disabled) -->
      <!--
      <div class="relative my-6">
        <div class="absolute inset-0 flex items-center">
          <div class="w-full border-t border-zinc-200 dark:border-zinc-700"></div>
        </div>
        <div class="relative flex justify-center text-sm">
          <span class="px-2 bg-white dark:bg-zinc-900 text-zinc-500">{{ $t('auth.orContinueWithEmail') }}</span>
        </div>
      </div>
      -->

      <!-- Error Alert -->
      <UAlert
        v-if="error"
        color="red"
        variant="soft"
        class="mb-4"
        :title="error"
        icon="i-heroicons-exclamation-circle"
      />

      <form @submit.prevent="onSubmit" class="space-y-4">
        <UFormGroup :label="$t('auth.emailOrUsername')" name="email">
          <UInput
            v-model="form.email"
            placeholder="your@email.com"
            icon="i-heroicons-envelope"
            required
          />
        </UFormGroup>

        <UFormGroup :label="$t('auth.password')" name="password">
          <UInput
            v-model="form.password"
            type="password"
            :placeholder="$t('auth.password')"
            icon="i-heroicons-lock-closed"
            required
          />
        </UFormGroup>

        <!-- Turnstile Verification -->
        <UFormGroup :label="$t('auth.verification')" name="turnstile">
          <AuthTurnstileCaptcha
            ref="turnstileRef"
            v-model="turnstileVerified"
            @success="onTurnstileSuccess"
            @fail="onTurnstileFail"
          />
        </UFormGroup>

        <UButton
          type="submit"
          block
          size="lg"
          color="black"
          :loading="loading"
        >
          {{ $t('auth.login') }}
        </UButton>
      </form>

      <template #footer>
        <div class="space-y-2 text-center">
          <p class="text-sm text-zinc-600 dark:text-zinc-400">
            {{ $t('auth.dontHaveAccount') }}
            <NuxtLink to="/auth/register" class="text-zinc-900 dark:text-zinc-100 font-medium hover:underline">
              {{ $t('auth.register') }}
            </NuxtLink>
          </p>
          <p class="text-sm">
            <NuxtLink to="/auth/forgot-password" class="text-zinc-500 hover:underline">
              {{ $t('auth.forgotPassword') }}
            </NuxtLink>
          </p>
        </div>
      </template>
    </UCard>
  </div>
</template>
