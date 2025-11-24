<script setup lang="ts">
import MarkdownIt from 'markdown-it'

import type { Entry } from '~/server/utils/mongoDb'

const route = useRoute()
const slug = route.params.slug as string
const md = new MarkdownIt()

const { data: entry, pending, error } = await useFetch<Entry>(`/api/entries/${slug}`)

const renderedContent = computed(() => {
  if (entry.value?.content) {
    return md.render(entry.value.content)
  }
  return ''
})
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950 py-8">
    <div class="container mx-auto px-4 max-w-7xl">
      <div v-if="pending" class="flex justify-center items-center py-20">
        <USkeleton class="h-96 w-full" />
      </div>

      <div v-else-if="entry" class="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <!-- Main Content -->
        <article class="lg:col-span-3 bg-white dark:bg-gray-900 rounded-lg shadow-sm p-6">
          <!-- Title -->
          <h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-3 font-title">
            {{ (entry as any).title }}
          </h1>

          <!-- Meta Info -->
          <div class="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-gray-400 mb-6 pb-4 border-b border-gray-200 dark:border-gray-800">
            <div class="flex items-center gap-1">
              <UIcon name="i-heroicons-user" class="w-3.5 h-3.5" />
              <span>Author ID: {{ (entry as any).authorId }}</span>
            </div>
            <div class="flex items-center gap-1">
              <UIcon name="i-heroicons-calendar" class="w-3.5 h-3.5" />
              <span>{{ new Date((entry as any).createdAt).toLocaleDateString() }}</span>
            </div>
            <div class="flex items-center gap-1">
              <UIcon name="i-heroicons-eye" class="w-3.5 h-3.5" />
              <span>{{ (entry as any).views }} views</span>
            </div>
            <UBadge :label="(entry as any).category" color="primary" variant="soft" size="xs" />
          </div>

          <!-- Content with compact wiki styling -->
          <div class="prose prose-sm dark:prose-invert max-w-none
            prose-headings:font-title
            prose-h1:text-xl prose-h1:mt-6 prose-h1:mb-3 prose-h1:border-b prose-h1:border-gray-200 prose-h1:pb-2 prose-h1:font-bold
            prose-h2:text-lg prose-h2:mt-5 prose-h2:mb-2 prose-h2:font-bold
            prose-h3:text-base prose-h3:mt-4 prose-h3:mb-2 prose-h3:font-bold
            prose-p:text-sm prose-p:leading-relaxed prose-p:my-2
            prose-li:text-sm prose-li:my-0.5
            prose-ul:my-2 prose-ol:my-2
            prose-code:text-xs prose-code:px-1 prose-code:py-0.5
            prose-pre:text-xs prose-pre:leading-relaxed prose-pre:my-3
            prose-blockquote:text-sm prose-blockquote:my-3
            prose-a:text-primary-600 prose-a:no-underline hover:prose-a:underline
            prose-strong:font-semibold
            prose-em:italic
            prose-table:text-sm
            prose-img:rounded-lg prose-img:my-3">
            <div v-html="renderedContent"></div>
          </div>

          <!-- Tags -->
          <div v-if="(entry as any).tags?.length" class="mt-8 pt-6 border-t border-gray-200 dark:border-gray-800">
            <div class="flex flex-wrap gap-1.5">
              <UBadge 
                v-for="tag in (entry as any).tags" 
                :key="tag" 
                :label="`#${tag}`"
                color="gray" 
                variant="soft" 
                size="xs"
              />
            </div>
          </div>
        </article>

        <!-- Sidebar -->
        <aside class="lg:col-span-1 space-y-4">
          <!-- Info Box -->
          <UCard>
            <template #header>
              <h3 class="text-sm font-bold font-title">Project Info</h3>
            </template>
            
            <div class="space-y-3 text-xs">
              <div v-if="(entry as any).language">
                <div class="text-gray-500 dark:text-gray-400 mb-0.5">Language</div>
                <div class="font-medium">{{ (entry as any).language }}</div>
              </div>

              <div v-if="(entry as any).type">
                <div class="text-gray-500 dark:text-gray-400 mb-0.5">Type</div>
                <div class="font-medium">{{ (entry as any).type }}</div>
              </div>

              <div v-if="(entry as any).license">
                <div class="text-gray-500 dark:text-gray-400 mb-0.5">License</div>
                <div class="font-medium">{{ (entry as any).license }}</div>
              </div>

              <div v-if="(entry as any).stars">
                <div class="text-gray-500 dark:text-gray-400 mb-0.5">Stars</div>
                <div class="flex items-center gap-1 font-medium">
                  <UIcon name="i-heroicons-star-solid" class="w-3 h-3 text-yellow-500" />
                  {{ (entry as any).stars?.toLocaleString() }}
                </div>
              </div>

              <div v-if="(entry as any).version">
                <div class="text-gray-500 dark:text-gray-400 mb-0.5">Version</div>
                <div class="font-medium font-mono">{{ (entry as any).version }}</div>
              </div>

              <div v-if="(entry as any).reliabilityIndex">
                <div class="text-gray-500 dark:text-gray-400 mb-0.5">Reliability</div>
                <div class="flex items-center gap-1">
                  <div class="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                    <div 
                      class="bg-green-500 h-1.5 rounded-full" 
                      :style="{ width: `${(entry as any).reliabilityIndex * 20}%` }"
                    ></div>
                  </div>
                  <span class="font-medium">{{ (entry as any).reliabilityIndex }}/5</span>
                </div>
              </div>

              <div v-if="(entry as any).securityRisk">
                <div class="text-gray-500 dark:text-gray-400 mb-0.5">Security Risk</div>
                <UBadge 
                  :label="(entry as any).securityRisk" 
                  :color="(entry as any).securityRisk === 'Low' ? 'green' : (entry as any).securityRisk === 'Medium' ? 'yellow' : 'red'"
                  variant="soft"
                  size="xs"
                />
              </div>
            </div>
          </UCard>

          <!-- Links -->
          <UCard>
            <template #header>
              <h3 class="text-sm font-bold font-title">Resources</h3>
            </template>
            
            <div class="space-y-2">
              <a 
                v-if="(entry as any).documentationUrl" 
                :href="(entry as any).documentationUrl" 
                target="_blank"
                class="flex items-center gap-2 text-xs text-primary-600 dark:text-primary-400 hover:underline"
              >
                <UIcon name="i-heroicons-document-text" class="w-3.5 h-3.5" />
                <span>Documentation</span>
              </a>

              <a 
                v-if="(entry as any).officialWebsiteUrl" 
                :href="(entry as any).officialWebsiteUrl" 
                target="_blank"
                class="flex items-center gap-2 text-xs text-primary-600 dark:text-primary-400 hover:underline"
              >
                <UIcon name="i-heroicons-globe-alt" class="w-3.5 h-3.5" />
                <span>Official Website</span>
              </a>

              <a 
                v-if="(entry as any).forumUrl" 
                :href="(entry as any).forumUrl" 
                target="_blank"
                class="flex items-center gap-2 text-xs text-primary-600 dark:text-primary-400 hover:underline"
              >
                <UIcon name="i-heroicons-chat-bubble-left-right" class="w-3.5 h-3.5" />
                <span>Community Forum</span>
              </a>

              <a 
                v-if="(entry as any).tutorialVideoUrl" 
                :href="(entry as any).tutorialVideoUrl" 
                target="_blank"
                class="flex items-center gap-2 text-xs text-primary-600 dark:text-primary-400 hover:underline"
              >
                <UIcon name="i-heroicons-play-circle" class="w-3.5 h-3.5" />
                <span>Video Tutorial</span>
              </a>
            </div>
          </UCard>

          <!-- User Reviews (if any) -->
          <UCard v-if="(entry as any).userProjectReviews?.length">
            <template #header>
              <h3 class="text-sm font-bold font-title">User Reviews</h3>
            </template>
            
            <div class="space-y-3">
              <div 
                v-for="(review, index) in (entry as any).userProjectReviews.slice(0, 3)" 
                :key="index"
                class="text-xs"
              >
                <div class="flex items-center justify-between mb-1">
                  <span class="font-medium">{{ review.user }}</span>
                  <div class="flex items-center gap-0.5">
                    <UIcon 
                      v-for="star in 5" 
                      :key="star" 
                      name="i-heroicons-star-solid" 
                      class="w-3 h-3"
                      :class="star <= review.rating ? 'text-yellow-500' : 'text-gray-300 dark:text-gray-600'"
                    />
                  </div>
                </div>
                <p class="text-gray-600 dark:text-gray-400 text-[11px] leading-relaxed">{{ review.comment }}</p>
              </div>
            </div>
          </UCard>
        </aside>
      </div>

      <div v-else class="text-center py-20">
        <UIcon name="i-heroicons-document-magnifying-glass" class="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h2 class="text-xl font-medium text-gray-900 dark:text-white">Entry not found</h2>
        <p class="text-gray-500 mt-2">The wiki entry you're looking for doesn't exist.</p>
        <UButton to="/" color="primary" variant="soft" class="mt-6">Back to Home</UButton>
      </div>
    </div>
  </div>
</template>
