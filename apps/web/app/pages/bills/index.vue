<script setup lang="ts">
import { onMounted } from 'vue'
import { useBillsList } from '~/composables/useBillsList'

const api = useBillsApi()
const list = useBillsList(api)

onMounted(() => {
  void list.load()
})

function onSelect(id: string) {
  return navigateTo(`/bills/${id}`)
}

function onSupplierInput(e: Event) {
  const value = (e.target as HTMLInputElement).value
  list.setSupplier(value)
}

function onTypeChange(e: Event) {
  const value = (e.target as HTMLSelectElement).value as 'electricity' | 'gas' | ''
  void list.setType(value === '' ? null : value)
}
</script>

<template>
  <section class="space-y-6">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-brand-600">Archivio</p>
        <h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-900">Bollette</h1>
        <p class="mt-1 text-sm text-slate-600">
          {{ list.total.value }} {{ list.total.value === 1 ? 'bolletta' : 'bollette' }} in archivio
        </p>
      </div>
      <NuxtLink
        to="/"
        class="inline-flex items-center gap-1.5 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-700"
      >
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke-linecap="round"/>
        </svg>
        Nuova bolletta
      </NuxtLink>
    </header>

    <div class="flex flex-wrap items-end gap-4 rounded-lg border border-slate-200 bg-white p-4">
      <label class="block text-sm">
        <span class="mb-1 block text-xs font-medium text-slate-600">Tipo</span>
        <select
          data-test="filter-type"
          :value="list.filters.type ?? ''"
          class="block rounded-md border border-slate-300 px-3 py-2 text-sm"
          @change="onTypeChange"
        >
          <option value="">Tutti</option>
          <option value="electricity">Luce</option>
          <option value="gas">Gas</option>
        </select>
      </label>

      <label class="block flex-1 text-sm">
        <span class="mb-1 block text-xs font-medium text-slate-600">Fornitore</span>
        <input
          data-test="filter-supplier"
          type="search"
          :value="list.filters.supplier"
          placeholder="es. Enel, Acme…"
          class="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          @input="onSupplierInput"
        />
      </label>
    </div>

    <Alert v-if="list.error.value" variant="error">
      {{ list.error.value.message }}
    </Alert>

    <div
      v-if="list.loading.value"
      class="overflow-hidden rounded-lg border border-slate-200 bg-white"
      data-test="bills-loading"
    >
      <table class="w-full border-collapse text-sm">
        <thead class="text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th class="px-3 py-2">Fornitore</th>
            <th class="px-3 py-2">Tipo</th>
            <th class="px-3 py-2">Periodo</th>
            <th class="px-3 py-2">Totale</th>
            <th class="px-3 py-2">Scadenza</th>
            <th class="px-3 py-2">Caricata</th>
          </tr>
        </thead>
        <Skeleton variant="table" :lines="5" :columns="6" />
      </table>
    </div>

    <div
      v-else-if="list.isEmpty.value"
      data-test="bills-empty"
      class="flex flex-col items-center gap-3 rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center"
    >
      <svg class="h-12 w-12 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
        <path d="M14 3v6h6" />
        <path d="M8 14h8M8 17h5" stroke-linecap="round" />
      </svg>
      <p class="text-sm text-slate-700">
        Nessuna bolletta in archivio.
      </p>
      <NuxtLink
        to="/"
        class="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
      >
        Carica la prima bolletta
      </NuxtLink>
    </div>

    <div v-else class="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <BillsTable :bills="list.bills.value" @select="onSelect" />
    </div>

    <div
      v-if="!list.isEmpty.value && !list.loading.value"
      class="flex items-center justify-between text-sm text-slate-600"
    >
      <span>Pagina {{ list.page.value }}</span>
      <div class="flex gap-2">
        <Button
          variant="secondary"
          :disabled="!list.hasPrev.value"
          @click="list.prevPage()"
        >
          ← Precedente
        </Button>
        <Button
          variant="secondary"
          :disabled="!list.hasNext.value"
          @click="list.nextPage()"
        >
          Successiva →
        </Button>
      </div>
    </div>
  </section>
</template>
