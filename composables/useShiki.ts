import { createHighlighter, type Highlighter } from 'shiki'

let highlighterPromise: Promise<Highlighter> | null = null

// Lazy load highlighter to avoid blocking initial page load
async function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['github-dark', 'github-light'],
      langs: [
        'javascript',
        'typescript',
        'vue',
        'vue-html',
        'html',
        'css',
        'scss',
        'json',
        'yaml',
        'markdown',
        'bash',
        'shell',
        'python',
        'rust',
        'go',
        'java',
        'kotlin',
        'swift',
        'ruby',
        'php',
        'sql',
        'graphql',
        'dockerfile',
        'nginx',
        'xml',
        'c',
        'cpp',
        'csharp',
        'diff',
        'plaintext'
      ]
    })
  }
  return highlighterPromise
}

// Language aliases mapping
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
  'dockerfile': 'dockerfile',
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

// Try to detect language from code content
function detectLanguage(code: string): string {
  // Common patterns for language detection
  const patterns: [RegExp, string][] = [
    [/^<template>|^<script|^<style/m, 'vue'],
    [/^import .+ from ['"]vue['"]|defineComponent|ref\(|reactive\(/m, 'vue'],
    [/^import .+ from|^export (default |const |function |class )|^const .+ = \(|=>/m, 'typescript'],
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
    if (pattern.test(code)) {
      return lang
    }
  }

  return 'plaintext'
}

export function useShiki() {
  const highlighter = ref<Highlighter | null>(null)
  const isLoading = ref(true)

  // Initialize highlighter
  onMounted(async () => {
    try {
      highlighter.value = await getHighlighter()
    } catch (e) {
      console.error('Failed to load Shiki highlighter:', e)
    } finally {
      isLoading.value = false
    }
  })

  // Highlight code with auto-detection
  const highlight = (code: string, lang?: string): string => {
    if (!highlighter.value) {
      // Fallback: return escaped HTML
      return `<pre><code>${escapeHtml(code)}</code></pre>`
    }

    // Normalize language
    let normalizedLang = (lang || '').toLowerCase().trim()
    normalizedLang = langAliases[normalizedLang] || normalizedLang

    // Auto-detect if no language specified or unknown
    const supportedLangs = highlighter.value.getLoadedLanguages()
    if (!normalizedLang || !supportedLangs.includes(normalizedLang as any)) {
      normalizedLang = detectLanguage(code)
    }

    // Final fallback to plaintext
    if (!supportedLangs.includes(normalizedLang as any)) {
      normalizedLang = 'plaintext'
    }

    try {
      return highlighter.value.codeToHtml(code, {
        lang: normalizedLang,
        themes: {
          light: 'github-light',
          dark: 'github-dark'
        }
      })
    } catch (e) {
      console.error('Shiki highlight error:', e)
      return `<pre><code>${escapeHtml(code)}</code></pre>`
    }
  }

  return {
    highlighter,
    isLoading,
    highlight,
    detectLanguage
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


