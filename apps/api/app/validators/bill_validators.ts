import { billFormSchema } from '@bolletta/shared'

export const ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
])

export const MIME_TO_EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

export const billPatchSchema = billFormSchema.partial().strict()
