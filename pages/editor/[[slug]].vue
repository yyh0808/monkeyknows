<script setup lang="ts">
import { randomUUID } from 'uncrypto'
import type { Section, SectionType } from '~/server/utils/mongoDb'

const route = useRoute()
const slug = route.params.slug as string | undefined
const auth = useAuthStore()

// Section type options
const sectionTypeOptions = [
  { value: 'introduction', label: 'Introduction' },
  { value: 'features', label: 'Features' },
  { value: 'installation', label: 'Installation' },
  { value: 'usage', label: 'Usage' },
  { value: 'api', label: 'API Reference' },
  { value: 'examples', label: 'Examples' },
  { value: 'troubleshooting', label: 'Troubleshooting' },
  { value: 'faq', label: 'FAQ' },
  { value: 'custom', label: 'Custom Section' }
]

const state = reactive({
  title: '',
  tags: [] as string[],
  sections: [] as Section[],
  // Expanded fields
  language: '',
  type: '',
  license: '',
  version: '',
  documentationUrl: '',
  officialWebsiteUrl: '',
  forumUrl: '',
  tutorialVideoUrl: '',
  securityRisk: '',
  reliabilityIndex: 0,
  applicableScenarios: [] as string[],
  comparison: [] as string[],
  dependencyTopology: [] as string[],
  
  loading: false
})

// Feedback Modal State
const showFeedbackModal = ref(false)
const feedbackTitle = ref('')
const feedbackMessage = ref('')
const feedbackPrUrl = ref('')
const feedbackIsSuccess = ref(false)

function closeFeedbackModal() {
  showFeedbackModal.value = false
  if (feedbackIsSuccess.value && !feedbackPrUrl.value) {
    // If success and no PR (admin direct save), redirect
    const targetSlug = slug || state.title.toLowerCase().replace(/ /g, '-')
    navigateTo(`/wiki/${targetSlug}`)
  }
}

function openPr() {
  if (feedbackPrUrl.value) {
    window.open(feedbackPrUrl.value, '_blank')
  }
}

onMounted(async () => {
  if (slug) {
    state.loading = true
    try {
      const { data } = await useFetch(`/api/entries/${slug}`)
      if (data.value) {
        const entry = data.value as any
        state.title = entry.title
        state.tags = entry.tags || []
        
        // Load sections (with backward compatibility for old data)
        if (entry.sections && Array.isArray(entry.sections)) {
          state.sections = entry.sections.map((s: any, index: number) => ({
            id: s.id || randomUUID(),
            type: s.type || 'custom',
            title: s.title,
            content: s.content,
            order: s.order !== undefined ? s.order : index,
            required: s.required || false
          }))
        } else if (entry.content) {
          // Migrate old single content field to introduction section
          state.sections = [{
            id: randomUUID(),
            type: 'introduction',
            title: 'Introduction',
            content: entry.content,
            order: 0,
            required: true
          }]
        }
        
        // Load expanded fields
        state.language = entry.language || ''
        state.type = entry.type || ''
        state.license = entry.license || ''
        state.version = entry.version || ''
        state.documentationUrl = entry.documentationUrl || ''
        state.officialWebsiteUrl = entry.officialWebsiteUrl || ''
        state.forumUrl = entry.forumUrl || ''
        state.tutorialVideoUrl = entry.tutorialVideoUrl || ''
        state.securityRisk = entry.securityRisk || ''
        state.reliabilityIndex = entry.reliabilityIndex || 0
        state.applicableScenarios = entry.applicableScenarios || []
        state.comparison = entry.comparison || []
        state.dependencyTopology = entry.dependencyTopology || []
      }
    } finally {
      state.loading = false
    }
  } else {
    // New entry - add default introduction section
    addSection()
  }
})

function addSection() {
  const newSection: Section = {
    id: randomUUID(),
    type: 'custom',
    title: '',
    content: '',
    order: state.sections.length,
    required: false
  }
  state.sections.push(newSection)
}

function removeSection(index: number) {
  state.sections.splice(index, 1)
  // Re-order remaining sections
  state.sections.forEach((s, i) => {
    s.order = i
  })
}

function moveSectionUp(index: number) {
  if (index === 0 || !state.sections[index] || !state.sections[index - 1]) return
  const temp = state.sections[index]!
  state.sections[index] = state.sections[index - 1]!
  state.sections[index - 1] = temp
  // Update orders
  state.sections.forEach((s, i) => {
    s.order = i
  })
}

function moveSectionDown(index: number) {
  if (index === state.sections.length - 1 || !state.sections[index] || !state.sections[index + 1]) return
  const temp = state.sections[index]!
  state.sections[index] = state.sections[index + 1]!
  state.sections[index + 1] = temp
  // Update orders
  state.sections.forEach((s, i) => {
    s.order = i
  })
}

// Image upload state
const uploadingImage = ref<Record<string, boolean>>({})

async function uploadImage(sectionId: string, textareaRef: HTMLTextAreaElement | null) {
  // Create file input
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  
  input.onchange = async (e: Event) => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (!file) return
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be less than 5MB')
      return
    }
    
    uploadingImage.value[sectionId] = true
    
    try {
      // Create FormData
      const formData = new FormData()
      formData.append('image', file)
      formData.append('entry_slug', slug || 'new-entry')
      
      // Upload to API
      const response = await $fetch('/api/entries/upload-image', {
        method: 'POST',
        body: formData
      })
      
      // Insert markdown image syntax
      const imageMarkdown = `![${file.name}](${response.imageUrl})`
      
      // Find the section and insert at cursor or end
      const section = state.sections.find(s => s.id === sectionId)
      if (section && textareaRef) {
        const start = textareaRef.selectionStart
        const end = textareaRef.selectionEnd
        const content = section.content
        
        // Insert at cursor position
        section.content = content.substring(0, start) + imageMarkdown + content.substring(end)
        
        // Set cursor after inserted text
        await nextTick()
        textareaRef.focus()
        const newPos = start + imageMarkdown.length
        textareaRef.setSelectionRange(newPos, newPos)
      } else if (section) {
        // No textarea ref, append to end
        section.content += (section.content ? '\n\n' : '') + imageMarkdown
      }
    } catch (error: any) {
      console.error('Image upload error:', error)
      alert(error.data?.statusMessage || 'Failed to upload image')
    } finally {
      uploadingImage.value[sectionId] = false
    }
  }
  
  input.click()
}

async function save() {
  if (!auth.user) {
    alert('Please login to save')
    return
  }
  
  if (!state.title.trim()) {
    alert('Title is required')
    return
  }
  
  if (state.sections.length === 0) {
    alert('Please add at least one section')
    return
  }
  
  // Validate sections
  for (const section of state.sections) {
    if (!section.title.trim() || !section.content.trim()) {
      alert(`Section "${section.title || 'Untitled'}" must have both title and content`)
      return
    }
  }
  
  state.loading = true
  try {
    const url = slug ? `/api/entries/${slug}` : '/api/entries'
    const method = slug ? 'PUT' : 'POST'
    
    const { data, error } = await useFetch(url, {
      method,
      body: {
        title: state.title,
        tags: state.tags,
        // Sanitize sections to remove DOM refs (HTMLDivElement)
        sections: state.sections.map(s => ({
          id: s.id,
          type: s.type,
          title: s.title,
          content: s.content,
          order: s.order,
          required: s.required
        })),
        // Expanded fields
        language: state.language,
        type: state.type,
        license: state.license,
        version: state.version,
        documentationUrl: state.documentationUrl,
        officialWebsiteUrl: state.officialWebsiteUrl,
        forumUrl: state.forumUrl,
        tutorialVideoUrl: state.tutorialVideoUrl,
        securityRisk: state.securityRisk,
        reliabilityIndex: state.reliabilityIndex,
        applicableScenarios: state.applicableScenarios,
        comparison: state.comparison,
        dependencyTopology: state.dependencyTopology
      }
    })
    
    if (error.value) throw error.value
    
    const response = data.value as any
    
    feedbackIsSuccess.value = true
    feedbackTitle.value = 'Success'
    
    if (response.prUrl || response.pr1Url) {
        feedbackPrUrl.value = response.prUrl || response.pr1Url
        feedbackMessage.value = 'Request submitted successfully! A Pull Request has been created for review.'
        showFeedbackModal.value = true
    } else {
        feedbackPrUrl.value = ''
        feedbackMessage.value = 'Entry saved successfully!'
        showFeedbackModal.value = true
        // Will redirect on close
    }
  } catch (e: any) {
    console.error('Save error:', e)
    const statusMessage = e.data?.statusMessage || e.message || 'Error saving entry'
    
    feedbackIsSuccess.value = false
    feedbackTitle.value = 'Error'
    feedbackMessage.value = `Failed to save: ${statusMessage}`
    feedbackPrUrl.value = ''
    showFeedbackModal.value = true
  } finally {
    state.loading = false
  }
}
</script>

<template>
  <div class="max-w-6xl mx-auto py-8 px-4">
    <h1 class="text-3xl font-bold mb-6 font-title">{{ slug ? $t('editor.editEntry') : $t('editor.newEntry') }}</h1>
    
    <div class="space-y-8">
      <!-- Basic Info -->
      <UCard>
        <template #header>
          <h2 class="text-lg font-bold font-title">{{ $t('editor.basicInfo') }}</h2>
        </template>
        
        <div class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <UFormGroup :label="$t('editor.title')" required>
                <UInput v-model="state.title" size="lg" :placeholder="$t('editor.title')" />
            </UFormGroup>
            <UFormGroup :label="$t('editor.version')">
                <UInput v-model="state.version" placeholder="e.g. 1.0.0" />
            </UFormGroup>
          </div>
          
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <UFormGroup :label="$t('editor.language')">
                <UInput v-model="state.language" placeholder="e.g. TypeScript" />
            </UFormGroup>
            <UFormGroup :label="$t('editor.type')">
                <UInput v-model="state.type" placeholder="e.g. Library" />
            </UFormGroup>
            <UFormGroup :label="$t('editor.license')">
                <UInput v-model="state.license" placeholder="e.g. MIT" />
            </UFormGroup>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <UFormGroup :label="$t('editor.documentationUrl')">
                <UInput v-model="state.documentationUrl" placeholder="https://..." />
            </UFormGroup>
            <UFormGroup :label="$t('editor.officialWebsite')">
                <UInput v-model="state.officialWebsiteUrl" placeholder="https://..." />
            </UFormGroup>
            <UFormGroup :label="$t('editor.forumUrl')">
                <UInput v-model="state.forumUrl" placeholder="https://..." />
            </UFormGroup>
            <UFormGroup :label="$t('editor.tutorialVideoUrl')">
                <UInput v-model="state.tutorialVideoUrl" placeholder="https://..." />
            </UFormGroup>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
             <UFormGroup :label="$t('editor.reliabilityIndex')">
                <UInput v-model="state.reliabilityIndex" type="number" min="0" max="10" />
             </UFormGroup>
             <UFormGroup :label="$t('editor.securityRisk')">
                <UInput v-model="state.securityRisk" placeholder="Low/Medium/High" />
             </UFormGroup>
          </div>

          <UFormGroup :label="$t('editor.tags')">
            <USelectMenu v-model="state.tags" multiple searchable creatable placeholder="Select or create tags" />
          </UFormGroup>

          <UFormGroup :label="$t('editor.applicableScenarios')">
            <USelectMenu v-model="state.applicableScenarios" multiple searchable creatable placeholder="Add scenarios" />
          </UFormGroup>

          <UFormGroup :label="$t('editor.comparison')">
            <USelectMenu v-model="state.comparison" multiple searchable creatable placeholder="Add comparisons" />
          </UFormGroup>
        </div>
      </UCard>

      <!-- Sections -->
      <UCard>
        <template #header>
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-bold font-title">{{ $t('editor.contentSections') }}</h2>
            <UButton @click="addSection" icon="i-heroicons-plus" size="sm" color="primary">
              {{ $t('editor.addSection') }}
            </UButton>
          </div>
        </template>
        
        <div class="space-y-4">
          <div v-if="state.sections.length === 0" class="text-center py-8 text-gray-500">
            {{ $t('editor.noSections') }}
          </div>
          
          <div
            v-for="(section, index) in state.sections"
            :key="section.id"
            class="border border-gray-200 dark:border-gray-800 rounded-lg p-4 space-y-3"
          >
            <div class="flex items-start justify-between gap-4">
              <div class="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                <UFormGroup :label="$t('editor.sectionType')" required>
                  <USelectMenu
                    v-model="section.type"
                    :options="sectionTypeOptions"
                    placeholder="Select type"
                    value-attribute="value"
                  />
                </UFormGroup>
                
                <UFormGroup :label="$t('editor.sectionTitle')" required>
                  <UInput v-model="section.title" placeholder="e.g. Getting Started" />
                </UFormGroup>
              </div>
              
              <div class="flex items-center gap-1 flex-shrink-0">
                <UButton
                  @click="moveSectionUp(index)"
                  :disabled="index === 0"
                  icon="i-heroicons-arrow-up"
                  size="xs"
                  color="gray"
                  variant="ghost"
                  title="Move up"
                />
                <UButton
                  @click="moveSectionDown(index)"
                  :disabled="index === state.sections.length - 1"
                  icon="i-heroicons-arrow-down"
                  size="xs"
                  color="gray"
                  variant="ghost"
                  title="Move down"
                />
                <UButton
                  @click="removeSection(index)"
                  icon="i-heroicons-trash"
                  size="xs"
                  color="red"
                  variant="ghost"
                  title="Delete section"
                />
              </div>
            </div>
            
            <UFormGroup :label="$t('editor.contentMarkdown')" required>
              <template #hint>
                <UButton
                  @click="(e) => uploadImage(section.id, e.target.closest('.space-y-3')?.querySelector('textarea'))"
                  :loading="uploadingImage[section.id]"
                  size="xs"
                  color="gray"
                  variant="soft"
                  icon="i-heroicons-photo"
                >
                  Upload Image
                </UButton>
              </template>
              <UTextarea
                :ref="el => { if (el) section._textareaRef = el.$el }"
                v-model="section.content"
                :rows="8"
                placeholder="# Heading&#10;&#10;Your content here..."
              />
            </UFormGroup>
            
            <div class="flex items-center gap-2 text-xs text-gray-500">
              <UIcon name="i-heroicons-information-circle" class="w-4 h-4" />
              <span>Section {{ index + 1 }} of {{ state.sections.length }}</span>
            </div>
          </div>
        </div>
      </UCard>
      
      <!-- Actions -->
      <div class="flex justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-800">
        <UButton to="/" color="gray" variant="ghost">{{ $t('editor.cancel') }}</UButton>
        <UButton @click="save" :loading="state.loading" size="lg" icon="i-heroicons-check">
            {{ slug ? $t('editor.updateEntry') : $t('editor.createEntry') }}
        </UButton>
      </div>
    </div>

    <!-- Feedback Modal -->
    <UModal v-model="showFeedbackModal">
      <UCard :ui="{ ring: '', divide: 'divide-y divide-gray-100 dark:divide-gray-800' }">
        <template #header>
          <div class="flex items-center gap-2">
            <UIcon 
              :name="feedbackIsSuccess ? 'i-heroicons-check-circle' : 'i-heroicons-exclamation-circle'" 
              :class="feedbackIsSuccess ? 'text-green-500' : 'text-red-500'"
              class="w-6 h-6"
            />
            <h3 class="text-base font-semibold leading-6 text-gray-900 dark:text-white">
              {{ feedbackTitle }}
            </h3>
          </div>
        </template>

        <div class="py-2 space-y-4">
          <p class="text-sm text-gray-500 dark:text-gray-400">
            {{ feedbackMessage }}
          </p>

          <div v-if="feedbackIsSuccess && feedbackPrUrl" class="space-y-2">
            <label class="text-xs font-medium text-gray-700 dark:text-gray-200">Pull Request URL</label>
            <div class="flex gap-2">
              <UInput :model-value="feedbackPrUrl" readonly class="flex-1" icon="i-heroicons-link" />
              <UButton @click="openPr" color="primary" variant="solid" icon="i-heroicons-arrow-top-right-on-square">
                Open
              </UButton>
            </div>
          </div>
        </div>

        <template #footer>
          <div class="flex justify-end">
            <UButton @click="closeFeedbackModal" color="gray" variant="ghost">
              Close
            </UButton>
          </div>
        </template>
      </UCard>
    </UModal>
  </div>
</template>
