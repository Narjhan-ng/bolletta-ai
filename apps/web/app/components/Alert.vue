<script setup lang="ts">
const props = defineProps<{
  variant: 'info' | 'success' | 'error' | 'warning'
}>()

const variants = {
  info: 'bg-sky-50 text-sky-800 border-sky-200',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  error: 'bg-red-50 text-red-800 border-red-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
}
</script>

<template>
  <div
    role="alert"
    :class="[
      'rounded-md border px-4 py-3 text-sm',
      variants[props.variant],
      `variant-${props.variant}`,
    ]"
  >
    <slot />
  </div>
</template>
