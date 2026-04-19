<script setup lang="ts">
import { ref } from 'vue'
import { useUploadFlow, ACCEPTED_MIMES } from '~/composables/useUploadFlow'

const api = useBillsApi()
const flow = useUploadFlow(api, (path) => navigateTo(path))

const dragOver = ref(false)
const inputEl = ref<HTMLInputElement | null>(null)

const acceptAttr = Array.from(ACCEPTED_MIMES).join(',')

function onBrowse() {
  inputEl.value?.click()
}

function onInputChange(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  if (f) flow.selectFile(f)
  input.value = ''
}

function onDrop(e: DragEvent) {
  dragOver.value = false
  const f = e.dataTransfer?.files?.[0]
  if (f) flow.selectFile(f)
}
</script>

<template>
  <section class="space-y-8">
    <header class="space-y-2 text-center sm:text-left">
      <p class="text-xs font-semibold uppercase tracking-wider text-brand-600">
        Estrazione automatica
      </p>
      <h1 class="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        Carica una bolletta
      </h1>
      <p class="max-w-2xl text-base text-slate-600">
        Carica il PDF o la foto di una bolletta luce o gas: la riconosciamo,
        estraiamo i campi chiave e ti mostriamo tutto il dettaglio.
      </p>
    </header>

    <div
      v-if="!flow.file.value"
      class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div
        data-test="dropzone"
        role="button"
        tabindex="0"
        aria-label="Trascina qui una bolletta oppure premi Invio per sceglierla"
        :class="[
          'flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed p-10 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 sm:p-14',
          dragOver
            ? 'border-brand-500 bg-brand-50 scale-[1.01]'
            : 'border-slate-300 bg-slate-50/60 hover:border-brand-400 hover:bg-brand-50/40',
        ]"
        @dragover.prevent="dragOver = true"
        @dragleave.prevent="dragOver = false"
        @drop.prevent="onDrop"
        @keydown.enter.prevent="onBrowse"
        @keydown.space.prevent="onBrowse"
      >
        <div class="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-600">
          <svg
            class="h-7 w-7"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            aria-hidden="true"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke-linecap="round" />
            <path d="M17 8l-5-5-5 5" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M12 3v12" stroke-linecap="round" />
          </svg>
        </div>
        <div class="space-y-1">
          <p class="text-base text-slate-800">
            <span class="font-semibold">Trascina qui il file</span> oppure
          </p>
          <Button variant="primary" @click="onBrowse">Scegli file</Button>
        </div>
        <p class="text-xs text-slate-500">PDF, JPG, PNG, WEBP — max 10 MB</p>
        <input
          ref="inputEl"
          type="file"
          :accept="acceptAttr"
          class="hidden"
          data-test="file-input"
          @change="onInputChange"
        />
      </div>
    </div>

    <div v-else class="space-y-3">
      <FilePreview
        :file="flow.file.value"
        :disabled="flow.loading.value"
        @remove="flow.clear()"
      />
      <div class="flex justify-end gap-2">
        <Button
          variant="ghost"
          :disabled="flow.loading.value"
          @click="flow.clear()"
        >
          Annulla
        </Button>
        <Button
          data-test="extract-btn"
          :loading="flow.loading.value"
          @click="flow.extract()"
        >
          Estrai
        </Button>
      </div>
    </div>

    <Alert v-if="flow.error.value" variant="error" data-test="upload-error">
      <div class="flex items-start justify-between gap-4">
        <span>{{ flow.error.value.message }}</span>
        <button
          type="button"
          class="shrink-0 text-sm font-medium underline"
          data-test="retry-upload"
          @click="flow.clear()"
        >
          Carica altro file
        </button>
      </div>
    </Alert>

    <div
      v-if="flow.loading.value"
      data-test="loading-msg"
      class="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700"
    >
      <svg class="h-5 w-5 animate-spin text-slate-500" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" opacity="0.25" />
        <path
          d="M22 12a10 10 0 0 1-10 10"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
        />
      </svg>
      <span>Sto leggendo la bolletta… può richiedere qualche secondo.</span>
    </div>
  </section>
</template>
