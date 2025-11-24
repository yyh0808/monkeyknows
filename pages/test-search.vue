<template>
  <div class="p-8">
    <h1 class="text-2xl font-bold mb-4">Search Navigation Test</h1>
    
    <div class="space-y-4">
      <div class="border p-4 rounded">
        <h2 class="font-bold mb-2">Test 1: Direct navigateTo</h2>
        <button 
          @click="test1" 
          class="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Navigate to /search?q=test1
        </button>
      </div>

      <div class="border p-4 rounded">
        <h2 class="font-bold mb-2">Test 2: Router push with path</h2>
        <button 
          @click="test2" 
          class="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          Router push /search?q=test2
        </button>
      </div>

      <div class="border p-4 rounded">
        <h2 class="font-bold mb-2">Test 3: NuxtLink component</h2>
        <NuxtLink 
          to="/search?q=test3"
          class="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 inline-block"
        >
          NuxtLink to /search?q=test3
        </NuxtLink>
      </div>

      <div class="border p-4 rounded">
        <h2 class="font-bold mb-2">Test 4: Form with router push</h2>
        <form @submit.prevent="test4">
          <input 
            v-model="query"
            type="text" 
            class="border px-2 py-1 mr-2"
            placeholder="Enter query"
          />
          <button 
            type="submit"
            class="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
          >
            Submit Form
          </button>
        </form>
      </div>

      <div class="border p-4 rounded bg-gray-100">
        <h2 class="font-bold mb-2">Console Output</h2>
        <div class="text-xs font-mono">{{ consoleOutput }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const router = useRouter()
const query = ref('testquery')
const consoleOutput = ref('Waiting for test...')

function test1() {
  consoleOutput.value = 'Test 1: Calling navigateTo...'
  console.log('[Test 1] Calling navigateTo("/search?q=test1")')
  navigateTo('/search?q=test1')
}

function test2() {
  consoleOutput.value = 'Test 2: Calling router.push...'
  console.log('[Test 2] Calling router.push({ path: "/search", query: { q: "test2" } })')
  router.push({ path: '/search', query: { q: 'test2' } })
}

function test4() {
  consoleOutput.value = `Test 4: Form submitted with query: ${query.value}`
  console.log('[Test 4] Form submit, calling router.push with query:', query.value)
  router.push({ path: '/search', query: { q: query.value } })
}
</script>
