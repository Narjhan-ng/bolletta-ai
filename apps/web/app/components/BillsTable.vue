<script setup lang="ts">
import type { BillRecord } from '~/composables/createBillsApi'

defineProps<{
  bills: BillRecord[]
}>()

const emit = defineEmits<{ select: [string] }>()

function formatAmount(n: number | null): string {
  if (n == null) return '—'
  return `${n.toFixed(2).replace('.', ',')} €`
}

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  const [y, m, d] = iso.slice(0, 10).split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}/${y}`
}

function formatPeriod(start: string | null, end: string | null): string {
  if (!start && !end) return '—'
  return `${formatDate(start)} → ${formatDate(end)}`
}

function typeLabel(type: 'electricity' | 'gas'): string {
  return type === 'electricity' ? 'Luce' : 'Gas'
}
</script>

<template>
  <table class="w-full min-w-[640px] border-collapse text-sm">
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
    <tbody>
      <tr
        v-for="b in bills"
        :key="b.id"
        data-test="bill-row"
        class="cursor-pointer border-t border-slate-200 hover:bg-slate-50"
        @click="emit('select', b.id)"
      >
        <td class="px-3 py-2 font-medium">{{ b.supplier }}</td>
        <td class="px-3 py-2">
          <span
            :class="[
              'inline-flex items-center rounded px-2 py-0.5 text-xs font-medium',
              b.type === 'electricity'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-sky-100 text-sky-800',
            ]"
          >
            {{ typeLabel(b.type) }}
          </span>
        </td>
        <td class="px-3 py-2 text-slate-600">
          {{ formatPeriod(b.periodStart, b.periodEnd) }}
        </td>
        <td class="px-3 py-2">{{ formatAmount(b.totalAmount) }}</td>
        <td class="px-3 py-2 text-slate-600">{{ formatDate(b.dueDate) }}</td>
        <td class="px-3 py-2 text-slate-500">{{ formatDate(b.createdAt) }}</td>
      </tr>
    </tbody>
  </table>
</template>
