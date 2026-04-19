<script setup lang="ts">
import { toRef } from 'vue'
import { useFilePreview } from '~/composables/useFilePreview'

const props = defineProps<{ file: File; disabled?: boolean }>()
defineEmits<{ remove: [] }>()

const fileRef = toRef(props, 'file')
const { thumbnailUrl, iconKey, sizeLabel } = useFilePreview(fileRef as never)
</script>

<template>
  <div
    class="flex items-center gap-4 rounded-lg border border-slate-200 bg-white p-4"
    data-test="file-preview"
  >
    <div class="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-md bg-slate-100">
      <img
        v-if="iconKey === 'image' && thumbnailUrl"
        :src="thumbnailUrl"
        :alt="props.file.name"
        data-test="file-thumbnail"
        class="h-full w-full rounded-md object-cover"
      />
      <svg
        v-else-if="iconKey === 'pdf'"
        data-test="file-icon-pdf"
        class="h-7 w-7 text-red-600"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
      >
        <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
        <path d="M14 3v6h6" />
        <text x="7.5" y="17" font-size="5" font-weight="700" fill="currentColor" stroke="none">
          PDF
        </text>
      </svg>
      <svg
        v-else
        data-test="file-icon-generic"
        class="h-7 w-7 text-slate-500"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
      >
        <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
        <path d="M14 3v6h6" />
      </svg>
    </div>

    <div class="min-w-0 flex-1">
      <p class="truncate font-medium text-slate-900">{{ props.file.name }}</p>
      <p class="text-xs text-slate-500">{{ sizeLabel }}</p>
    </div>

    <button
      type="button"
      data-test="remove-file"
      :disabled="props.disabled"
      class="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
      aria-label="Rimuovi file"
      @click="$emit('remove')"
    >
      <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
    </button>
  </div>
</template>
