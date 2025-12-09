<script setup lang="ts">
const { t } = useI18n()
const toast = useToast()
const config = useRuntimeConfig()

// Form state
const form = reactive({
  name: '',
  email: '',
  subject: '',
  message: ''
})
const loading = ref(false)
const turnstileVerified = ref(false)
const turnstileToken = ref('')
const turnstileRef = ref<{ reset: () => void } | null>(null)
const error = ref('')
const submitted = ref(false)

// Subject options
const subjectOptions = computed(() => [
  { value: 'technical', label: t('contact.subjectTechnical') },
  { value: 'feature', label: t('contact.subjectFeature') },
  { value: 'partnership', label: t('contact.subjectPartnership') },
  { value: 'other', label: t('contact.subjectOther') }
])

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

async function onSubmit() {
  // Validate form
  if (!form.name.trim()) {
    error.value = t('contact.nameRequired')
    return
  }

  if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    error.value = t('contact.invalidEmail')
    return
  }

  if (!form.subject) {
    error.value = t('contact.subjectRequired')
    return
  }

  if (!form.message.trim()) {
    error.value = t('contact.messageRequired')
    return
  }

  if (form.message.trim().length < 10) {
    error.value = t('contact.messageTooShort')
    return
  }

  // Check Turnstile verification
  if (!turnstileVerified.value) {
    toast.add({
      title: t('auth.turnstileRequired'),
      description: t('auth.turnstileRequiredDesc'),
      icon: 'i-heroicons-shield-exclamation',
      color: 'amber'
    })
    return
  }

  loading.value = true
  error.value = ''

  try {
    const apiUrl = workerApiUrl
      ? `${workerApiUrl}/api/email/contact`
      : '/api/email/contact'

    // Get the selected subject label
    const selectedSubject = subjectOptions.value.find(s => s.value === form.subject)
    const subjectLabel = selectedSubject?.label || form.subject

    await $fetch(apiUrl, {
      method: 'POST',
      body: {
        name: form.name.trim(),
        email: form.email,
        subject: subjectLabel,
        message: form.message.trim(),
        turnstileToken: turnstileToken.value
      }
    })

    submitted.value = true
    toast.add({
      title: t('contact.successTitle'),
      description: t('contact.successDesc'),
      icon: 'i-heroicons-check-circle',
      color: 'green'
    })
  } catch (e: any) {
    const errorMessage = e.data?.error || e.statusMessage || t('contact.submitFailed')
    error.value = errorMessage
    toast.add({
      title: t('contact.submitFailed'),
      description: errorMessage,
      icon: 'i-heroicons-exclamation-circle',
      color: 'red'
    })
    turnstileRef.value?.reset()
    turnstileVerified.value = false
    turnstileToken.value = ''
  } finally {
    loading.value = false
  }
}

function resetForm() {
  form.name = ''
  form.email = ''
  form.subject = ''
  form.message = ''
  submitted.value = false
  error.value = ''
  turnstileRef.value?.reset()
  turnstileVerified.value = false
  turnstileToken.value = ''
}
</script>

<template>
  <div class="min-h-screen bg-zinc-50 dark:bg-zinc-950">
    <UContainer class="py-12">
      <div class="max-w-2xl mx-auto">
        <!-- Header -->
        <div class="text-center mb-8">
          <h1 class="text-3xl font-bold text-zinc-900 dark:text-zinc-100 font-title mb-2">
            {{ $t('contact.title') }}
          </h1>
          <p class="text-zinc-600 dark:text-zinc-400">
            {{ $t('contact.subtitle') }}
          </p>
        </div>

        <!-- Success State -->
        <div v-if="submitted" class="text-center py-12">
          <div class="w-20 h-20 mx-auto mb-6 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
            <UIcon name="i-heroicons-check-circle" class="w-12 h-12 text-green-600 dark:text-green-400" />
          </div>
          <h2 class="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            {{ $t('contact.thankYou') }}
          </h2>
          <p class="text-zinc-600 dark:text-zinc-400 mb-6">
            {{ $t('contact.thankYouDesc') }}
          </p>
          <div class="flex justify-center gap-4">
            <UButton
              color="gray"
              variant="outline"
              @click="resetForm"
            >
              {{ $t('contact.sendAnother') }}
            </UButton>
            <UButton
              color="black"
              to="/"
            >
              {{ $t('contact.backToHome') }}
            </UButton>
          </div>
        </div>

        <!-- Contact Form -->
        <UCard v-else class="shadow-subtle">
          <!-- Error Alert -->
          <UAlert
            v-if="error"
            color="red"
            variant="soft"
            class="mb-6"
            :title="error"
            icon="i-heroicons-exclamation-circle"
          />

          <form @submit.prevent="onSubmit" class="space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <!-- Name -->
              <UFormGroup :label="$t('contact.name')" name="name" required>
                <UInput
                  v-model="form.name"
                  :placeholder="$t('contact.namePlaceholder')"
                  icon="i-heroicons-user"
                  required
                />
              </UFormGroup>

              <!-- Email -->
              <UFormGroup :label="$t('contact.email')" name="email" required>
                <UInput
                  v-model="form.email"
                  type="email"
                  :placeholder="$t('contact.emailPlaceholder')"
                  icon="i-heroicons-envelope"
                  required
                />
              </UFormGroup>
            </div>

            <!-- Subject -->
            <UFormGroup :label="$t('contact.subject')" name="subject" required>
              <USelect
                v-model="form.subject"
                :options="subjectOptions"
                :placeholder="$t('contact.subjectPlaceholder')"
                option-attribute="label"
                value-attribute="value"
              />
            </UFormGroup>

            <!-- Message -->
            <UFormGroup :label="$t('contact.message')" name="message" required>
              <UTextarea
                v-model="form.message"
                :placeholder="$t('contact.messagePlaceholder')"
                :rows="6"
                required
              />
              <template #hint>
                <span :class="form.message.length < 10 ? 'text-amber-500' : 'text-zinc-400'">
                  {{ form.message.length }} / 10 {{ $t('contact.minCharacters') }}
                </span>
              </template>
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

            <!-- Submit Button -->
            <UButton
              type="submit"
              block
              size="lg"
              color="black"
              :loading="loading"
              :disabled="!turnstileVerified || !form.name || !form.email || !form.subject || !form.message"
            >
              <template #leading>
                <UIcon name="i-heroicons-paper-airplane" />
              </template>
              {{ $t('contact.submit') }}
            </UButton>
          </form>
        </UCard>

        <!-- Contact Info Cards -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
          <div class="bg-white dark:bg-zinc-900 rounded-lg p-6 text-center border border-zinc-200 dark:border-zinc-800">
            <div class="w-12 h-12 mx-auto mb-3 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
              <UIcon name="i-heroicons-envelope" class="w-6 h-6 text-zinc-600 dark:text-zinc-400" />
            </div>
            <h3 class="font-medium text-zinc-900 dark:text-zinc-100 mb-1">{{ $t('contact.emailUs') }}</h3>
            <p class="text-sm text-zinc-500">contact@monkeyknows.wiki</p>
          </div>

          <div class="bg-white dark:bg-zinc-900 rounded-lg p-6 text-center border border-zinc-200 dark:border-zinc-800">
            <div class="w-12 h-12 mx-auto mb-3 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
              <UIcon name="i-heroicons-chat-bubble-left-right" class="w-6 h-6 text-zinc-600 dark:text-zinc-400" />
            </div>
            <h3 class="font-medium text-zinc-900 dark:text-zinc-100 mb-1">{{ $t('contact.responseTime') }}</h3>
            <p class="text-sm text-zinc-500">{{ $t('contact.responseTimeDesc') }}</p>
          </div>

          <div class="bg-white dark:bg-zinc-900 rounded-lg p-6 text-center border border-zinc-200 dark:border-zinc-800">
            <div class="w-12 h-12 mx-auto mb-3 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
              <UIcon name="i-lucide-github" class="w-6 h-6 text-zinc-600 dark:text-zinc-400" />
            </div>
            <h3 class="font-medium text-zinc-900 dark:text-zinc-100 mb-1">{{ $t('contact.openSource') }}</h3>
            <a href="https://github.com" target="_blank" class="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
              {{ $t('contact.viewOnGithub') }}
            </a>
          </div>
        </div>
      </div>
    </UContainer>
  </div>
</template>

