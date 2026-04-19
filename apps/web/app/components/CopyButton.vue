<script setup lang="ts">
import { useClipboard } from '~/composables/useClipboard'

const props = defineProps<{ text: string; label?: string }>()

const { copy, copied } = useClipboard()

async function onClick() {
  await copy(props.text)
}
</script>

<template>
  <button
    type="button"
    data-test="copy-button"
    :aria-label="copied ? 'JSON copiato' : 'Copia JSON'"
    :class="[
      'inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium transition-colors',
      copied
        ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
        : 'text-slate-700 hover:bg-slate-50',
    ]"
    @click="onClick"
  >
    <svg v-if="copied" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
      <path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    <svg v-else class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
    <span>{{ copied ? 'Copiato!' : (props.label ?? 'Copia') }}</span>
  </button>
</template>
