<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    data: unknown
    name?: string | number | null
    depth?: number
    initialDepth?: number
  }>(),
  { depth: 0, initialDepth: 2, name: null }
)

const isObject = computed(
  () => props.data !== null && typeof props.data === 'object'
)
const isArray = computed(() => Array.isArray(props.data))

const entries = computed<[string | number, unknown][]>(() => {
  if (!isObject.value) return []
  if (isArray.value) {
    return (props.data as unknown[]).map((v, i) => [i, v])
  }
  return Object.entries(props.data as Record<string, unknown>)
})

const expanded = ref(props.depth < props.initialDepth)
function toggle() {
  expanded.value = !expanded.value
}

function formatPrimitive(v: unknown): string {
  if (v === null) return 'null'
  if (typeof v === 'string') return `"${v}"`
  return String(v)
}

function primitiveClass(v: unknown): string {
  if (v === null) return 'text-slate-500'
  if (typeof v === 'string') return 'text-emerald-700'
  if (typeof v === 'number') return 'text-sky-700'
  if (typeof v === 'boolean') return 'text-amber-700'
  return 'text-slate-900'
}
</script>

<template>
  <div class="font-mono text-xs leading-6">
    <template v-if="isObject">
      <button
        type="button"
        data-test="json-toggle"
        class="mr-1 inline-flex w-4 cursor-pointer select-none text-slate-500 hover:text-slate-900"
        @click="toggle"
      >
        <span v-if="expanded">▾</span>
        <span v-else>▸</span>
      </button>
      <span v-if="name !== null" class="text-slate-700">
        <span class="text-slate-500">{{ name }}</span>
        <span class="text-slate-400">: </span>
      </span>
      <span class="text-slate-500">{{ isArray ? '[' : '{' }}</span>
      <span v-if="!expanded" class="text-slate-400">
        {{ entries.length }} {{ entries.length === 1 ? 'elemento' : 'elementi' }}
      </span>
      <span v-if="!expanded" class="text-slate-500">{{ isArray ? ']' : '}' }}</span>
      <div v-if="expanded" class="border-l border-slate-200 pl-3">
        <div v-for="[k, v] in entries" :key="String(k)" class="flex flex-wrap items-start">
          <JsonViewer
            :data="v"
            :name="k"
            :depth="depth + 1"
            :initial-depth="initialDepth"
          />
        </div>
      </div>
      <span v-if="expanded" class="text-slate-500">{{ isArray ? ']' : '}' }}</span>
    </template>
    <template v-else>
      <span v-if="name !== null">
        <span class="text-slate-500">{{ name }}</span>
        <span class="text-slate-400">: </span>
      </span>
      <span :class="primitiveClass(data)">{{ formatPrimitive(data) }}</span>
    </template>
  </div>
</template>
