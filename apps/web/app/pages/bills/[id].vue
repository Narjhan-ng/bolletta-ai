<script setup lang="ts">
import { onMounted, computed, ref } from 'vue'
import { useBillForm } from '~/composables/useBillForm'

const route = useRoute()
const api = useBillsApi()
const form = useBillForm(api)

const billId = computed(() => String(route.params.id))

onMounted(async () => {
  await form.load(billId.value)
})

const rawUrl = computed(() =>
  form.bill.value ? api.downloadRawUrl(form.bill.value.id) : '#'
)

const rawFilename = computed(() =>
  form.bill.value ? `bill-${form.bill.value.id}.json` : 'bill.json'
)

const jsonOpen = ref(false)
</script>

<template>
  <section class="space-y-6">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <NuxtLink to="/bills" class="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-600">
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="m15 18-6-6 6-6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          Torna alla lista
        </NuxtLink>
        <h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-900">
          <template v-if="form.bill.value">{{ form.bill.value.supplier }}</template>
          <template v-else>Bolletta</template>
        </h1>
        <p v-if="form.bill.value" class="mt-1 text-xs text-slate-500">
          Estratta con <span class="font-medium text-slate-700">{{ form.bill.value.extractionModel }}</span> — costo
          € {{ form.bill.value.extractionCostEur.toFixed(4) }}
        </p>
      </div>
      <a
        v-if="form.bill.value"
        :href="rawUrl"
        :download="rawFilename"
        data-test="download-raw"
        class="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-brand-400 hover:text-brand-700"
      >
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Scarica JSON
      </a>
    </header>

    <div
      v-if="form.loading.value"
      class="space-y-4 rounded-lg border border-slate-200 bg-white p-6"
      data-test="detail-loading"
    >
      <Skeleton :lines="2" />
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Skeleton v-for="i in 4" :key="i" :lines="2" />
      </div>
    </div>

    <Alert v-if="form.submitError.value" variant="error">
      {{ form.submitError.value.message }}
    </Alert>

    <form
      v-if="form.bill.value"
      class="space-y-5"
      @submit.prevent="form.save()"
    >
      <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div class="mb-4 flex items-center gap-2">
          <span class="inline-flex h-7 w-7 items-center justify-center rounded-md bg-brand-50 text-brand-600">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M3 9.5 12 3l9 6.5V21a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1z" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </span>
          <h3 class="text-sm font-semibold text-slate-900">Fornitura</h3>
        </div>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Tipo">
            <select
              v-model="form.values.type"
              class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-brand-500"
            >
              <option value="electricity">Luce</option>
              <option value="gas">Gas</option>
            </select>
          </FormField>

          <FormField label="Fornitore" :error="form.errors.value.supplier">
            <input
              v-model="form.values.supplier"
              type="text"
              class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-brand-500"
            />
          </FormField>

          <FormField label="Intestatario">
            <input
              v-model="form.values.customerName"
              type="text"
              class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-brand-500"
            />
          </FormField>

          <FormField label="POD / PDR">
            <input
              v-model="form.values.podPdr"
              type="text"
              class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-brand-500"
            />
          </FormField>
        </div>
      </section>

      <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div class="mb-4 flex items-center gap-2">
          <span class="inline-flex h-7 w-7 items-center justify-center rounded-md bg-brand-50 text-brand-600">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="3" y="5" width="18" height="16" rx="2"/>
              <path d="M16 3v4M8 3v4M3 10h18" stroke-linecap="round"/>
            </svg>
          </span>
          <h3 class="text-sm font-semibold text-slate-900">Periodo e consumo</h3>
        </div>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Periodo inizio" :error="form.errors.value.periodStart">
            <input
              v-model="form.values.periodStart"
              type="date"
              class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-brand-500"
            />
          </FormField>

          <FormField label="Periodo fine" :error="form.errors.value.periodEnd">
            <input
              v-model="form.values.periodEnd"
              type="date"
              class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-brand-500"
            />
          </FormField>

          <FormField label="Consumo">
            <input
              v-model.number="form.values.consumption"
              type="number"
              step="0.001"
              class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-brand-500"
            />
          </FormField>

          <FormField label="Unità">
            <select
              v-model="form.values.consumptionUnit"
              class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-brand-500"
            >
              <option :value="null">—</option>
              <option value="kWh">kWh</option>
              <option value="Smc">Smc</option>
            </select>
          </FormField>
        </div>
      </section>

      <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div class="mb-4 flex items-center gap-2">
          <span class="inline-flex h-7 w-7 items-center justify-center rounded-md bg-brand-50 text-brand-600">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </span>
          <h3 class="text-sm font-semibold text-slate-900">Importo</h3>
        </div>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Totale (€)">
            <input
              v-model.number="form.values.totalAmount"
              type="number"
              step="0.01"
              class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-brand-500"
            />
          </FormField>

          <FormField label="Scadenza" :error="form.errors.value.dueDate">
            <input
              v-model="form.values.dueDate"
              type="date"
              class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-brand-500"
            />
          </FormField>

          <FormField label="Numero fattura" class="md:col-span-2">
            <input
              v-model="form.values.invoiceNumber"
              type="text"
              class="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-brand-500"
            />
          </FormField>
        </div>
      </section>

      <div class="flex items-center justify-end gap-3">
        <Transition name="fade">
          <span
            v-if="form.savedAt.value && !form.isDirty.value"
            class="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-sm font-medium text-emerald-700"
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
              <path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            Salvato
          </span>
        </Transition>
        <Button
          type="submit"
          variant="success"
          :loading="form.saving.value"
          :disabled="!form.isDirty.value"
        >
          Salva
        </Button>
      </div>
    </form>

    <section
      v-if="form.bill.value"
      class="overflow-hidden rounded-lg border border-slate-200 bg-white"
    >
      <div class="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          data-test="json-collapse"
          :aria-expanded="jsonOpen"
          aria-controls="json-panel"
          class="flex flex-1 items-center gap-2 text-left text-sm font-medium text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 rounded"
          @click="jsonOpen = !jsonOpen"
        >
          <span
            class="inline-block text-slate-400 transition-transform duration-200"
            :class="jsonOpen ? 'rotate-90' : ''"
            aria-hidden="true"
          >▸</span>
          <span>Dettaglio completo (JSON)</span>
        </button>
        <CopyButton
          v-if="jsonOpen"
          :text="JSON.stringify(form.bill.value.rawExtraction, null, 2)"
          label="Copia JSON"
        />
      </div>
      <Transition name="collapse">
        <div
          v-if="jsonOpen"
          id="json-panel"
          class="grid border-t border-slate-200 bg-slate-50"
          style="grid-template-rows: 1fr"
        >
          <div class="overflow-auto p-4 min-h-0">
            <JsonViewer :data="form.bill.value.rawExtraction" />
          </div>
        </div>
      </Transition>
    </section>
  </section>
</template>
