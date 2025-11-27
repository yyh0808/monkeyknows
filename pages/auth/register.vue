<script setup lang="ts">
const auth = useAuthStore()
const form = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  emailCode: ''
})
const loading = ref(false)
const turnstileVerified = ref(false)
const turnstileToken = ref('')
const turnstileRef = ref<{ reset: () => void } | null>(null)
const error = ref('')
const codeSent = ref(false)
const codeSending = ref(false)
const codeCountdown = ref(0)

function onTurnstileSuccess(token: string) {
  turnstileVerified.value = true
  turnstileToken.value = token
}

function onTurnstileFail() {
  turnstileVerified.value = false
  turnstileToken.value = ''
}

// Send email verification code
async function sendCode() {
  const isDev = process.env.NODE_ENV !== 'production'
  if (!form.email || (!isDev && !turnstileVerified.value)) {
    error.value = 'Please enter email and complete verification first'
    return
  }

  codeSending.value = true
  error.value = ''

  try {
    await $fetch('/api/auth/send-code', {
      method: 'POST',
      body: {
        email: form.email,
        turnstileToken: turnstileToken.value
      }
    })
    codeSent.value = true
    // Start countdown
    codeCountdown.value = 60
    const timer = setInterval(() => {
      codeCountdown.value--
      if (codeCountdown.value <= 0) {
        clearInterval(timer)
      }
    }, 1000)
  } catch (e: any) {
    error.value = e.statusMessage || 'Failed to send verification code'
  } finally {
    codeSending.value = false
  }
}

async function onSubmit() {
  // Validate form
  if (form.password !== form.confirmPassword) {
    error.value = 'Passwords do not match'
    return
  }

  if (form.password.length < 8) {
    error.value = 'Password must be at least 8 characters'
    return
  }

  // In development mode, allow submission without turnstile if not configured
  const isDev = process.env.NODE_ENV !== 'production'
  if (!isDev && !turnstileVerified.value) {
    error.value = 'Please complete the verification'
    return
  }

  error.value = ''
  loading.value = true

  try {
    await auth.register({
      username: form.username,
      email: form.email,
      password: form.password,
      turnstileToken: turnstileToken.value,
      emailCode: form.emailCode || undefined
    })
    navigateTo('/')
  } catch (e: any) {
    error.value = e.statusMessage || e.message || 'Registration failed'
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
  <div class="flex items-center justify-center min-h-screen bg-zinc-50 dark:bg-zinc-950 px-4 py-8">
    <UCard class="w-full max-w-md shadow-subtle">
      <template #header>
        <h1 class="text-xl font-bold text-center text-zinc-900 dark:text-zinc-100 font-title">{{ $t('auth.register') }}</h1>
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
          <span class="px-2 bg-white dark:bg-zinc-900 text-zinc-500">{{ $t('auth.orCreateWithEmail') }}</span>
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
        <UFormGroup :label="$t('auth.username')" name="username" hint="3-20 characters, alphanumeric only">
          <UInput
            v-model="form.username"
            placeholder="your_username"
            icon="i-heroicons-user"
            required
            pattern="^[a-zA-Z0-9_]{3,20}$"
          />
        </UFormGroup>

        <UFormGroup :label="$t('auth.email')" name="email">
          <UInput
            v-model="form.email"
            type="email"
            placeholder="your@email.com"
            icon="i-heroicons-envelope"
            required
          />
        </UFormGroup>

        <UFormGroup :label="$t('auth.password')" name="password" hint="At least 8 characters">
          <UInput
            v-model="form.password"
            type="password"
            :placeholder="$t('auth.password')"
            icon="i-heroicons-lock-closed"
            required
            minlength="8"
          />
        </UFormGroup>

        <UFormGroup :label="$t('auth.confirmPassword')" name="confirmPassword">
          <UInput
            v-model="form.confirmPassword"
            type="password"
            :placeholder="$t('auth.confirmPassword')"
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

        <!-- Email Verification Code (Optional) -->
        <UFormGroup :label="$t('auth.emailVerificationCode')" name="emailCode" hint="Optional">
          <div class="flex gap-2">
            <UInput
              v-model="form.emailCode"
              placeholder="6-digit code"
              class="flex-1"
              maxlength="6"
            />
            <UButton
              type="button"
              color="gray"
              :loading="codeSending"
              :disabled="!form.email || codeCountdown > 0"
              @click="sendCode"
            >
              {{ codeCountdown > 0 ? `${codeCountdown}s` : $t('auth.sendCode') }}
            </UButton>
          </div>
        </UFormGroup>

        <UButton
          type="submit"
          block
          size="lg"
          color="black"
          :loading="loading"
          :disabled="false"
        >
          {{ $t('auth.createAccount') }}
        </UButton>

        <p class="text-xs text-zinc-500 text-center">
          {{ $t('auth.termsAgreement') }}
          <NuxtLink to="/terms" class="text-zinc-700 dark:text-zinc-300 hover:underline">{{ $t('auth.terms') }}</NuxtLink>
          and
          <NuxtLink to="/privacy" class="text-zinc-700 dark:text-zinc-300 hover:underline">{{ $t('auth.privacy') }}</NuxtLink>
        </p>
      </form>

      <template #footer>
        <p class="text-sm text-center text-zinc-600 dark:text-zinc-400">
          {{ $t('auth.alreadyHaveAccount') }}
          <NuxtLink to="/auth/login" class="text-zinc-900 dark:text-zinc-100 font-medium hover:underline">
            {{ $t('auth.login') }}
          </NuxtLink>
        </p>
      </template>
    </UCard>
  </div>
</template>
