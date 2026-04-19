import { type Ref, computed, getCurrentInstance, onBeforeUnmount, ref, watch } from 'vue'

export type FileIconKey = 'image' | 'pdf' | 'other'

export function useFilePreview(file: Ref<File | null>) {
  const thumbnailUrl = ref<string | null>(null)

  function releaseThumb() {
    if (thumbnailUrl.value) {
      URL.revokeObjectURL(thumbnailUrl.value)
      thumbnailUrl.value = null
    }
  }

  watch(
    file,
    (f) => {
      releaseThumb()
      if (f && f.type.startsWith('image/')) {
        thumbnailUrl.value = URL.createObjectURL(f)
      }
    },
    { immediate: true }
  )

  if (getCurrentInstance()) {
    onBeforeUnmount(releaseThumb)
  }

  const iconKey = computed<FileIconKey | null>(() => {
    const f = file.value
    if (!f) return null
    if (f.type.startsWith('image/')) return 'image'
    if (f.type === 'application/pdf') return 'pdf'
    return 'other'
  })

  const sizeLabel = computed<string | null>(() => {
    const f = file.value
    if (!f) return null
    const kb = f.size / 1024
    if (kb < 1024) return `${kb.toFixed(1)} KB`
    return `${(kb / 1024).toFixed(2)} MB`
  })

  return { thumbnailUrl, iconKey, sizeLabel }
}
