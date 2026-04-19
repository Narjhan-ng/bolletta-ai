import { computed, reactive, ref } from 'vue'
import { billFormSchema, type BillFormInput } from '@bolletta/shared'
import { ApiError, type BillsApi, type BillRecord } from './createBillsApi'
import { friendlyMessage } from './useUploadFlow'

type FormApi = Pick<BillsApi, 'getBill' | 'updateBill'>

const FIELDS: (keyof BillFormInput)[] = [
  'type',
  'supplier',
  'customerName',
  'podPdr',
  'periodStart',
  'periodEnd',
  'consumption',
  'consumptionUnit',
  'totalAmount',
  'dueDate',
  'invoiceNumber',
]

function pickFormFields(bill: BillRecord): BillFormInput {
  return {
    type: bill.type,
    supplier: bill.supplier,
    customerName: bill.customerName,
    podPdr: bill.podPdr,
    periodStart: bill.periodStart,
    periodEnd: bill.periodEnd,
    consumption: bill.consumption,
    consumptionUnit: bill.consumptionUnit,
    totalAmount: bill.totalAmount,
    dueDate: bill.dueDate,
    invoiceNumber: bill.invoiceNumber,
  }
}

function emptyValues(): BillFormInput {
  return {
    type: 'electricity',
    supplier: '',
    customerName: null,
    podPdr: null,
    periodStart: null,
    periodEnd: null,
    consumption: null,
    consumptionUnit: null,
    totalAmount: null,
    dueDate: null,
    invoiceNumber: null,
  }
}

export function useBillForm(api: FormApi) {
  const bill = ref<BillRecord | null>(null)
  const values = reactive<BillFormInput>(emptyValues())
  const initial = ref<BillFormInput>(emptyValues())
  const errors = ref<Partial<Record<keyof BillFormInput, string>>>({})
  const submitError = ref<{ code: string; message: string } | null>(null)
  const loading = ref(false)
  const saving = ref(false)
  const savedAt = ref<number | null>(null)

  const dirtyFields = computed<(keyof BillFormInput)[]>(() =>
    FIELDS.filter((f) => values[f] !== initial.value[f])
  )
  const isDirty = computed(() => dirtyFields.value.length > 0)

  async function load(id: string) {
    loading.value = true
    submitError.value = null
    try {
      const b = await api.getBill(id)
      bill.value = b
      const picked = pickFormFields(b)
      Object.assign(values, picked)
      initial.value = { ...picked }
      errors.value = {}
      savedAt.value = null
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError('UNKNOWN', String(e), 0)
      submitError.value = { code: err.code, message: friendlyMessage(err.code, err.message) }
    } finally {
      loading.value = false
    }
  }

  function validate(): boolean {
    const parsed = billFormSchema.safeParse({ ...values })
    if (parsed.success) {
      errors.value = {}
      return true
    }
    const next: Partial<Record<keyof BillFormInput, string>> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof BillFormInput | undefined
      if (key && !next[key]) next[key] = issue.message
    }
    errors.value = next
    return false
  }

  async function save(): Promise<boolean> {
    if (!bill.value) return false
    if (!validate()) return false
    const dirty = dirtyFields.value
    if (dirty.length === 0) {
      savedAt.value = Date.now()
      return true
    }
    const patch: Partial<BillFormInput> = {}
    for (const f of dirty) {
      ;(patch as any)[f] = values[f]
    }
    saving.value = true
    submitError.value = null
    try {
      const updated = await api.updateBill(bill.value.id, patch)
      bill.value = updated
      const picked = pickFormFields(updated)
      Object.assign(values, picked)
      initial.value = { ...picked }
      savedAt.value = Date.now()
      return true
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError('UNKNOWN', String(e), 0)
      submitError.value = { code: err.code, message: friendlyMessage(err.code, err.message) }
      return false
    } finally {
      saving.value = false
    }
  }

  return {
    bill,
    values,
    errors,
    submitError,
    loading,
    saving,
    savedAt,
    dirtyFields,
    isDirty,
    load,
    save,
    validate,
  }
}

