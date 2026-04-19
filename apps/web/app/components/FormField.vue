<script setup lang="ts">
const props = defineProps<{
  label: string
  error?: string | null
  hint?: string | null
}>()
</script>

<template>
  <label class="block space-y-1">
    <span class="text-sm font-medium text-slate-700">{{ props.label }}</span>
    <slot />
    <span v-if="props.hint && !props.error" class="block text-xs text-slate-500">
      {{ props.hint }}
    </span>
    <span
      v-if="props.error"
      data-test="field-error"
      class="block text-xs text-red-600"
    >
      {{ props.error }}
    </span>
  </label>
</template>
