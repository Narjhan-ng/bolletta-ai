import { ref } from 'vue'
import { ApiError, type BillsApi, type BillRecord } from './createBillsApi'

export const ACCEPTED_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
])
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

const MESSAGES: Record<string, string> = {
  INVALID_MIME: 'Formato non supportato. Usa PDF, JPG, PNG o WEBP.',
  FILE_TOO_LARGE: 'Il file supera i 10 MB.',
  NOT_A_BILL: 'Il documento non sembra una bolletta gas/luce.',
  EXTRACTION_FAILED: 'Non sono riuscito a leggere i campi dalla bolletta.',
  MODEL_ERROR: 'Il servizio AI non è raggiungibile. Riprova tra poco.',
  NO_FILE: 'Seleziona un file prima di continuare.',
  UNKNOWN: 'Errore imprevisto. Riprova.',
}

export function friendlyMessage(code: string, fallback?: string): string {
  return MESSAGES[code] ?? fallback ?? MESSAGES.UNKNOWN
}

type UploadApi = Pick<BillsApi, 'uploadBill'>
type Navigate = (path: string) => void | Promise<unknown>

export function useUploadFlow(api: UploadApi, navigate: Navigate) {
  const file = ref<File | null>(null)
  const loading = ref(false)
  const error = ref<{ code: string; message: string } | null>(null)

  function selectFile(f: File) {
    if (!ACCEPTED_MIMES.has(f.type)) {
      file.value = null
      error.value = { code: 'INVALID_MIME', message: friendlyMessage('INVALID_MIME') }
      return
    }
    if (f.size > MAX_UPLOAD_BYTES) {
      file.value = null
      error.value = { code: 'FILE_TOO_LARGE', message: friendlyMessage('FILE_TOO_LARGE') }
      return
    }
    file.value = f
    error.value = null
  }

  function clear() {
    file.value = null
    error.value = null
  }

  async function extract(): Promise<BillRecord | null> {
    if (!file.value || loading.value) return null
    loading.value = true
    error.value = null
    try {
      const bill = await api.uploadBill(file.value)
      await navigate(`/bills/${bill.id}`)
      return bill
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError('UNKNOWN', String(e), 0)
      error.value = { code: err.code, message: friendlyMessage(err.code, err.message) }
      return null
    } finally {
      loading.value = false
    }
  }

  return { file, loading, error, selectFile, clear, extract }
}
