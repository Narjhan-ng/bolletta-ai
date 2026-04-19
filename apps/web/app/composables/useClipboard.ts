import { ref } from 'vue'

export function useClipboard(opts?: { resetMs?: number }) {
  const resetMs = opts?.resetMs ?? 1500
  const copied = ref(false)
  let timer: ReturnType<typeof setTimeout> | null = null

  async function copy(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text)
      copied.value = true
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        copied.value = false
      }, resetMs)
      return true
    } catch {
      copied.value = false
      return false
    }
  }

  return { copy, copied }
}
