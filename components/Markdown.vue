<script setup lang="ts">
import MarkdownIt from 'markdown-it'

const props = defineProps<{
  source: string
}>()

const md = new MarkdownIt()
const content = computed(() => md.render(props.source))
</script>

<template>
  <div v-html="content" class="inline-markdown"></div>
</template>

<style>
.inline-markdown p {
  margin: 0;
  display: inline;
}
.inline-markdown strong {
  font-weight: 600;
  color: inherit;
}
</style>
