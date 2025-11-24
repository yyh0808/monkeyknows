<script setup lang="ts">
const route = useRoute()
const slug = route.params.slug as string | undefined
const auth = useAuthStore()

const state = reactive({
  title: '',
  content: '',
  tags: [] as string[],
  loading: false
})

onMounted(async () => {
  if (slug) {
    state.loading = true
    try {
      const { data } = await useFetch(`/api/entries/${slug}`)
      if (data.value) {
        state.title = data.value.title
        state.content = data.value.sections?.[0]?.content || ''
        state.tags = data.value.tags || []
      }
    } finally {
      state.loading = false
    }
  }
})

async function save() {
  if (!auth.user) {
    alert('Please login to save')
    return
  }
  
  state.loading = true
  try {
    const url = slug ? `/api/entries/${slug}` : '/api/entries'
    const method = slug ? 'PUT' : 'POST'
    
    const { data, error } = await useFetch(url, {
      method,
      body: {
        title: state.title,
        content: state.content,
        tags: state.tags
      }
    })
    
    if (error.value) throw error.value
    
    navigateTo(`/wiki/${data.value?.slug}`)
  } catch (e: any) {
    alert(e.statusMessage || 'Error saving entry')
  } finally {
    state.loading = false
  }
}
</script>

<template>
  <div class="max-w-4xl mx-auto">
    <h1 class="text-3xl font-bold mb-6 font-title">{{ slug ? 'Edit Entry' : 'New Entry' }}</h1>
    
    <div class="space-y-4">
      <UFormGroup label="Title">
        <UInput v-model="state.title" size="lg" placeholder="Entry Title" />
      </UFormGroup>
      
      <UFormGroup label="Content (Markdown)">
        <UTextarea v-model="state.content" :rows="15" placeholder="# Heading\n\nContent..." />
      </UFormGroup>
      
      <UFormGroup label="Tags">
        <USelectMenu v-model="state.tags" multiple searchable creatable placeholder="Select or create tags" />
      </UFormGroup>
      
      <div class="flex justify-end gap-4">
        <UButton to="/" color="gray" variant="ghost">Cancel</UButton>
        <UButton @click="save" :loading="state.loading">Save Entry</UButton>
      </div>
    </div>
  </div>
</template>
