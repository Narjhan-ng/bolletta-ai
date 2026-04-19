<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  lines?: number
  variant?: 'block' | 'table'
  columns?: number
}>()

const count = computed(() => props.lines ?? 3)
const cols = computed(() => props.columns ?? 6)
const variant = computed(() => props.variant ?? 'block')

const widths = ['w-11/12', 'w-10/12', 'w-9/12', 'w-full', 'w-8/12']
</script>

<template>
  <div v-if="variant === 'block'" class="space-y-2" aria-busy="true" aria-live="polite">
    <div
      v-for="i in count"
      :key="i"
      data-test="skeleton-line"
      class="skeleton h-4"
      :class="widths[(i - 1) % widths.length]"
    />
  </div>
  <tbody v-else>
    <tr v-for="i in count" :key="i" data-test="skeleton-row" class="border-t border-slate-200">
      <td v-for="c in cols" :key="c" class="px-3 py-3">
        <div
          data-test="skeleton-line"
          class="skeleton h-3"
          :class="widths[(c - 1) % widths.length]"
        />
      </td>
    </tr>
  </tbody>
</template>
