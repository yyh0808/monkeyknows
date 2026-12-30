<script setup lang="ts">
import { createHighlighter, type Highlighter } from 'shiki'

const props = defineProps<{
  code: string
  lang?: string
}>()

const colorMode = useColorMode()
const highlightedCode = ref('')
const copied = ref(false)
const isClient = ref(false)
let highlighter: Highlighter | null = null

// Language aliases
const langAliases: Record<string, string> = {
  'js': 'javascript',
  'ts': 'typescript',
  'py': 'python',
  'rb': 'ruby',
  'yml': 'yaml',
  'sh': 'bash',
  'zsh': 'bash',
  'console': 'bash',
  'terminal': 'bash',
  'docker': 'dockerfile',
  'c++': 'cpp',
  'c#': 'csharp',
  'cs': 'csharp',
  'kt': 'kotlin',
  'gql': 'graphql',
  'md': 'markdown',
  'text': 'plaintext',
  'txt': 'plaintext',
  '': 'plaintext'
}

// Detect language from code content
function detectLanguage(code: string): string {
  const patterns: [RegExp, string][] = [
    [/^<template>|^<script|^<style/m, 'vue'],
    [/^import .+ from ['"]vue['"]|defineComponent|ref\(|reactive\(/m, 'vue'],
    [/^import .+ from|^export (default |const |function |class )|=>/m, 'typescript'],
    [/^function |^var |^let |^const |console\.|document\.|window\./m, 'javascript'],
    [/^<!DOCTYPE|^<html|^<head|^<body/mi, 'html'],
    [/^def |^class .+:|^import |^from .+ import|print\(|if __name__/m, 'python'],
    [/^fn |^let mut |^use |^impl |^struct |^enum |pub fn/m, 'rust'],
    [/^func |^package |^import \(|^type .+ struct/m, 'go'],
    [/^public class |^private |^protected |System\.out\.print/m, 'java'],
    [/^SELECT |^INSERT |^UPDATE |^DELETE |^CREATE TABLE|^ALTER /mi, 'sql'],
    [/^\$ |^npm |^yarn |^pnpm |^git |^cd |^mkdir |^curl |^wget/m, 'bash'],
    [/^FROM |^RUN |^CMD |^COPY |^WORKDIR |^EXPOSE /m, 'dockerfile'],
    [/^apiVersion:|^kind:|^metadata:|^spec:/m, 'yaml'],
    [/^\{[\s\S]*"[\w]+":[\s\S]*\}$/m, 'json'],
    [/^type .+ \{|^query |^mutation |^subscription /m, 'graphql'],
    [/^server \{|^location |^upstream /m, 'nginx'],
  ]
  for (const [pattern, lang] of patterns) {
    if (pattern.test(code)) return lang
  }
  return 'plaintext'
}

// Get normalized language
function getNormalizedLang(): string {
  let lang = (props.lang || '').toLowerCase().trim()
  lang = langAliases[lang] || lang
  if (!lang) lang = detectLanguage(props.code)
  return lang || 'plaintext'
}

// Highlight code
async function highlightCode() {
  // Only run on client side to avoid SSR issues
  if (!isClient.value) {
    return
  }

  const code = props.code
  const lang = getNormalizedLang()
  const theme = colorMode.value === 'dark' ? 'github-dark' : 'github-light'

  try {
    if (!highlighter) {
      highlighter = await createHighlighter({
        themes: ['github-dark', 'github-light'],
        langs: [
          'javascript', 'typescript', 'vue', 'vue-html', 'html', 'css', 'scss',
          'json', 'yaml', 'markdown', 'bash', 'shell', 'python', 'rust', 'go',
          'java', 'kotlin', 'swift', 'ruby', 'php', 'sql', 'graphql', 'dockerfile',
          'nginx', 'xml', 'c', 'cpp', 'csharp', 'diff', 'plaintext'
        ]
      })
    }

    const supportedLangs = highlighter.getLoadedLanguages()
    const finalLang = supportedLangs.includes(lang as any) ? lang : 'plaintext'

    highlightedCode.value = highlighter.codeToHtml(code, {
      lang: finalLang,
      theme: theme
    })
  } catch (e) {
    console.error('Shiki error:', e)
    highlightedCode.value = `<pre class="shiki"><code>${escapeHtml(code)}</code></pre>`
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

// Copy code to clipboard
async function copyCode() {
  try {
    await navigator.clipboard.writeText(props.code)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch (e) {
    console.error('Copy failed:', e)
  }
}

// Initial highlight
onMounted(() => {
  isClient.value = true
  // Use nextTick to ensure DOM is ready
  nextTick(() => {
    highlightCode()
  })
})

// Re-highlight when theme changes
watch(() => colorMode.value, () => {
  if (isClient.value) {
    highlightCode()
  }
})

// Re-highlight when code/lang changes
watch([() => props.code, () => props.lang], () => {
  if (isClient.value) {
    highlightCode()
  }
})
</script>

<template>
  <div class="code-block-container group relative my-4">
    <!-- Toolbar: Language Badge + Copy Button -->
    <div class="absolute right-3 top-3 z-10 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-200">
      <!-- Language Badge -->
      <span 
        v-if="lang" 
        class="px-2 py-1 text-xs font-medium rounded-md
          bg-gray-200/80 dark:bg-gray-700/80 
          text-gray-600 dark:text-gray-300
          backdrop-blur-sm"
      >
        {{ lang }}
      </span>
      
      <!-- Copy Button -->
      <button
        @click="copyCode"
        class="p-1.5 rounded-md transition-colors
          bg-gray-200/80 dark:bg-gray-700/80 
          hover:bg-gray-300/90 dark:hover:bg-gray-600/90
          text-gray-600 dark:text-gray-300
          hover:text-gray-900 dark:hover:text-white
          backdrop-blur-sm"
        :title="copied ? 'Copied!' : 'Copy code'"
      >
        <svg v-if="!copied" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
        <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
        </svg>
      </button>
    </div>
    
    <!-- Code Content -->
    <div 
      v-if="highlightedCode"
      class="code-content"
      v-html="highlightedCode"
    />
    
    <!-- Fallback while loading -->
    <pre v-else class="shiki-fallback"><code>{{ code }}</code></pre>
  </div>
</template>

<style scoped>
.code-block-container {
  @apply rounded-lg overflow-hidden;
}

/* Shiki output styling */
.code-content :deep(pre) {
  @apply !m-0 !rounded-lg overflow-x-auto;
  @apply !bg-gray-50 dark:!bg-gray-900;
  @apply border border-gray-200 dark:border-gray-700;
  /* Increased padding for better spacing */
  padding: 1.25rem 1.5rem !important;
}

.code-content :deep(pre code) {
  @apply font-mono text-xs leading-relaxed;
  @apply block;
  /* Remove any selection styling */
  user-select: text;
  -webkit-user-select: text;
}

/* Ensure line content doesn't have extra padding */
.code-content :deep(pre code .line) {
  @apply block;
}

/* Remove any default selection background on code */
.code-content :deep(pre)::selection,
.code-content :deep(pre) *::selection {
  @apply bg-blue-500/30;
}

/* Fallback styling */
.shiki-fallback {
  @apply !m-0 !rounded-lg overflow-x-auto;
  @apply bg-gray-50 dark:bg-gray-900;
  @apply border border-gray-200 dark:border-gray-700;
  /* Increased padding for better spacing */
  padding: 1.25rem 1.5rem !important;
}

.shiki-fallback code {
  @apply font-mono text-xs leading-relaxed text-gray-800 dark:text-gray-200;
  @apply block whitespace-pre;
}
</style>

