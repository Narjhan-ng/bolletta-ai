import { computed, reactive, ref } from 'vue'
import { ApiError, type BillsApi, type BillRecord, type ListFilters } from './createBillsApi'

type ListApi = Pick<BillsApi, 'listBills'>

const DEFAULT_PER_PAGE = 20
const DEBOUNCE_MS = 300

export function useBillsList(api: ListApi) {
  const bills = ref<BillRecord[]>([])
  const total = ref(0)
  const page = ref(1)
  const perPage = ref(DEFAULT_PER_PAGE)
  const loading = ref(false)
  const error = ref<{ code: string; message: string } | null>(null)
  const hasLoaded = ref(false)

  const filters = reactive<{ type: 'electricity' | 'gas' | null; supplier: string }>({
    type: null,
    supplier: '',
  })

  let debounceHandle: ReturnType<typeof setTimeout> | null = null

  const isEmpty = computed(() => hasLoaded.value && bills.value.length === 0)
  const hasNext = computed(() => page.value * perPage.value < total.value)
  const hasPrev = computed(() => page.value > 1)

  function buildQuery(): ListFilters {
    const q: ListFilters = { page: page.value, perPage: perPage.value }
    if (filters.type) q.type = filters.type
    if (filters.supplier && filters.supplier.trim() !== '') q.supplier = filters.supplier
    return q
  }

  async function load() {
    loading.value = true
    error.value = null
    try {
      const res = await api.listBills(buildQuery())
      bills.value = res.data
      total.value = res.meta.total
      hasLoaded.value = true
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError('UNKNOWN', String(e), 0)
      error.value = { code: err.code, message: err.message }
    } finally {
      loading.value = false
    }
  }

  async function setType(value: 'electricity' | 'gas' | null) {
    filters.type = value
    page.value = 1
    await load()
  }

  function setSupplier(value: string) {
    filters.supplier = value
    page.value = 1
    if (debounceHandle) clearTimeout(debounceHandle)
    debounceHandle = setTimeout(() => {
      debounceHandle = null
      void load()
    }, DEBOUNCE_MS)
  }

  async function nextPage() {
    if (!hasNext.value) return
    page.value += 1
    await load()
  }

  async function prevPage() {
    if (!hasPrev.value) return
    page.value -= 1
    await load()
  }

  return {
    bills,
    total,
    page,
    perPage,
    filters,
    loading,
    error,
    isEmpty,
    hasNext,
    hasPrev,
    load,
    setType,
    setSupplier,
    nextPage,
    prevPage,
  }
}
