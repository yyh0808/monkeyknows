<script setup lang="ts">
const { t } = useI18n()
const toast = useToast()
const config = useRuntimeConfig()

// Form state
const step = ref<'email' | 'code' | 'password'>('email')
const form = reactive({
  email: '',
  code: '',
  newPassword: '',
  confirmPassword: ''
})
const loading = ref(false)
const turnstileVerified = ref(false)
const turnstileToken = ref('')
const turnstileRef = ref<{ reset: () => void } | null>(null)
const error = ref('')
const codeSending = ref(false)
const codeCountdown = ref(0)

// Worker API base URL
const workerApiUrl = config.public.workerApiUrl || ''

function onTurnstileSuccess(token: string) {
  turnstileVerified.value = true
  turnstileToken.value = token
}

function onTurnstileFail() {
  turnstileVerified.value = false
  turnstileToken.value = ''
}

// Send verification code
async function sendCode() {
  // Validate email
  if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    toast.add({
      title: t('auth.invalidEmail'),
      icon: 'i-heroicons-exclamation-circle',
      color: 'red'
    })
    return
  }

  // Check Turnstile verification first
  if (!turnstileVerified.value) {
    toast.add({
      title: t('auth.turnstileRequired'),
      description: t('auth.turnstileRequiredDesc'),
      icon: 'i-heroicons-shield-exclamation',
      color: 'amber'
    })
    return
  }

  codeSending.value = true
  error.value = ''

  try {
    const apiUrl = workerApiUrl
      ? `${workerApiUrl}/api/email/send-code`
      : '/api/email/send-code'

    await $fetch(apiUrl, {
      method: 'POST',
      body: {
        email: form.email,
        turnstileToken: turnstileToken.value,
        purpose: 'reset_password'
      }
    })

    toast.add({
      title: t('auth.codeSent'),
      description: t('auth.codeSentDesc'),
      icon: 'i-heroicons-check-circle',
      color: 'green'
    })

    // Move to code step
    step.value = 'code'

    // Start countdown
    codeCountdown.value = 60
    const timer = setInterval(() => {
      codeCountdown.value--
      if (codeCountdown.value <= 0) {
        clearInterval(timer)
      }
    }, 1000)
  } catch (e: any) {
    const errorMessage = e.data?.error || e.statusMessage || t('auth.sendCodeFailed')
    error.value = errorMessage
    toast.add({
      title: t('auth.sendCodeFailed'),
      description: errorMessage,
      icon: 'i-heroicons-exclamation-circle',
      color: 'red'
    })
  } finally {
    codeSending.value = false
  }
}

// Verify code
async function verifyCode() {
  if (!form.code || form.code.length !== 6) {
    error.value = t('auth.invalidCode')
    return
  }

  loading.value = true
  error.value = ''

  try {
    const apiUrl = workerApiUrl
      ? `${workerApiUrl}/api/email/verify-code`
      : '/api/email/verify-code'

    await $fetch(apiUrl, {
      method: 'POST',
      body: {
        email: form.email,
        code: form.code,
        purpose: 'reset_password'
      }
    })

    // Move to password step
    step.value = 'password'
  } catch (e: any) {
    const errorMessage = e.data?.error || e.statusMessage || t('auth.invalidCode')
    error.value = errorMessage
  } finally {
    loading.value = false
  }
}

// Reset password
async function resetPassword() {
  // Validate passwords
  if (form.newPassword.length < 8) {
    error.value = t('auth.passwordLength')
    return
  }

  if (form.newPassword !== form.confirmPassword) {
    error.value = t('auth.passwordsDoNotMatch')
    return
  }

  loading.value = true
  error.value = ''

  try {
    const apiUrl = workerApiUrl
      ? `${workerApiUrl}/api/auth/reset-password`
      : '/api/auth/reset-password'

    await $fetch(apiUrl, {
      method: 'POST',
      body: {
        email: form.email,
        code: form.code,
        newPassword: form.newPassword
      }
    })

    toast.add({
      title: t('auth.passwordResetSuccess'),
      description: t('auth.passwordResetSuccessDesc'),
      icon: 'i-heroicons-check-circle',
      color: 'green'
    })

    // Redirect to login
    navigateTo('/auth/login')
  } catch (e: any) {
    const errorMessage = e.data?.error || e.statusMessage || t('auth.passwordResetFailed')
    error.value = errorMessage
    toast.add({
      title: t('auth.passwordResetFailed'),
      description: errorMessage,
      icon: 'i-heroicons-exclamation-circle',
      color: 'red'
    })
  } finally {
    loading.value = false
  }
}

// Go back to previous step
function goBack() {
  if (step.value === 'code') {
    step.value = 'email'
  } else if (step.value === 'password') {
    step.value = 'code'
  }
  error.value = ''
}
</script>

<template>
  <div class="flex items-center justify-center min-h-screen bg-zinc-50 dark:bg-zinc-950 px-4 py-8">
    <UCard class="w-full max-w-md shadow-subtle">
      <template #header>
        <div class="flex items-center gap-2">
          <UButton
            v-if="step !== 'email'"
            color="gray"
            variant="ghost"
            icon="i-heroicons-arrow-left"
            size="sm"
            @click="goBack"
          />
          <h1 class="text-xl font-bold text-zinc-900 dark:text-zinc-100 font-title flex-1 text-center">
            {{ $t('auth.forgotPassword') }}
          </h1>
          <div v-if="step !== 'email'" class="w-8"></div>
        </div>
      </template>

      <!-- Progress Steps -->
      <div class="flex items-center justify-center gap-2 mb-6">
        <div
          class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors"
          :class="step === 'email' ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900' : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-500'"
        >
          1
        </div>
        <div class="w-8 h-0.5 bg-zinc-200 dark:bg-zinc-700"></div>
        <div
          class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors"
          :class="step === 'code' ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900' : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-500'"
        >
          2
        </div>
        <div class="w-8 h-0.5 bg-zinc-200 dark:bg-zinc-700"></div>
        <div
          class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors"
          :class="step === 'password' ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900' : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-500'"
        >
          3
        </div>
      </div>

      <!-- Error Alert -->
      <UAlert
        v-if="error"
        color="red"
        variant="soft"
        class="mb-4"
        :title="error"
        icon="i-heroicons-exclamation-circle"
      />

      <!-- Step 1: Email Input -->
      <form v-if="step === 'email'" @submit.prevent="sendCode" class="space-y-4">
        <p class="text-sm text-zinc-600 dark:text-zinc-400 text-center mb-4">
          {{ $t('auth.forgotPasswordDesc') }}
        </p>

        <UFormGroup :label="$t('auth.email')" name="email">
          <UInput
            v-model="form.email"
            type="email"
            placeholder="your@email.com"
            icon="i-heroicons-envelope"
            required
          />
        </UFormGroup>

        <!-- Turnstile Verification -->
        <UFormGroup :label="$t('auth.verification')" name="turnstile" required>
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
          :loading="codeSending"
          :disabled="!form.email || !turnstileVerified"
        >
          {{ $t('auth.sendCode') }}
        </UButton>
      </form>

      <!-- Step 2: Code Verification -->
      <form v-else-if="step === 'code'" @submit.prevent="verifyCode" class="space-y-4">
        <p class="text-sm text-zinc-600 dark:text-zinc-400 text-center mb-4">
          {{ $t('auth.enterCodeDesc', { email: form.email }) }}
        </p>

        <UFormGroup :label="$t('auth.verificationCode')" name="code">
          <UInput
            v-model="form.code"
            :placeholder="$t('auth.emailCodePlaceholder')"
            maxlength="6"
            pattern="[0-9]{6}"
            class="text-center text-2xl tracking-widest"
            required
          />
        </UFormGroup>

        <div class="flex justify-center">
          <UButton
            type="button"
            color="gray"
            variant="ghost"
            size="sm"
            :disabled="codeCountdown > 0"
            @click="sendCode"
          >
            {{ codeCountdown > 0 ? $t('auth.resendCodeIn', { seconds: codeCountdown }) : $t('auth.resendCode') }}
          </UButton>
        </div>

        <UButton
          type="submit"
          block
          size="lg"
          color="black"
          :loading="loading"
          :disabled="!form.code || form.code.length !== 6"
        >
          {{ $t('auth.verifyCode') }}
        </UButton>
      </form>

      <!-- Step 3: New Password -->
      <form v-else-if="step === 'password'" @submit.prevent="resetPassword" class="space-y-4">
        <p class="text-sm text-zinc-600 dark:text-zinc-400 text-center mb-4">
          {{ $t('auth.newPasswordDesc') }}
        </p>

        <UFormGroup :label="$t('auth.newPassword')" name="newPassword" :hint="$t('auth.passwordHint')">
          <UInput
            v-model="form.newPassword"
            type="password"
            :placeholder="$t('auth.newPassword')"
            icon="i-heroicons-lock-closed"
            required
            minlength="8"
          />
        </UFormGroup>

        <UFormGroup :label="$t('auth.confirmNewPassword')" name="confirmPassword">
          <UInput
            v-model="form.confirmPassword"
            type="password"
            :placeholder="$t('auth.confirmNewPassword')"
            icon="i-heroicons-lock-closed"
            required
          />
        </UFormGroup>

        <UButton
          type="submit"
          block
          size="lg"
          color="black"
          :loading="loading"
          :disabled="!form.newPassword || form.newPassword.length < 8 || form.newPassword !== form.confirmPassword"
        >
          {{ $t('auth.resetPassword') }}
        </UButton>
      </form>

      <template #footer>
        <p class="text-sm text-center text-zinc-600 dark:text-zinc-400">
          {{ $t('auth.rememberPassword') }}
          <NuxtLink to="/auth/login" class="text-zinc-900 dark:text-zinc-100 font-medium hover:underline">
            {{ $t('auth.backToLogin') }}
          </NuxtLink>
        </p>
      </template>
    </UCard>
  </div>
</template>

