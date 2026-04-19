import { writeFile, mkdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import app from '@adonisjs/core/services/app'
import { DateTime } from 'luxon'
import Bill from '#models/bill'
import type { BillExtractor, BillExtractionResult } from '@bolletta/shared'
import { MIME_TO_EXT } from '#validators/bill_validators'

export interface UploadInput {
  fileBuffer: Buffer
  mimeType: string
}

export function storageDir(): string {
  return app.makePath('storage/bills')
}

export async function saveUploadedFile(buffer: Buffer, mimeType: string): Promise<string> {
  const ext = MIME_TO_EXT[mimeType] ?? 'bin'
  const filename = `${randomUUID()}.${ext}`
  const dir = storageDir()
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, filename), buffer)
  return filename
}

export async function deleteStoredFile(filename: string): Promise<void> {
  try {
    await unlink(join(storageDir(), filename))
  } catch {
    /* ignore */
  }
}

export async function processUpload(
  extractor: BillExtractor,
  input: UploadInput
): Promise<Bill> {
  const filename = await saveUploadedFile(input.fileBuffer, input.mimeType)
  try {
    const { result, meta } = await extractor.extract(input)
    return await persistBill(result, meta, filename, input.mimeType)
  } catch (err) {
    await deleteStoredFile(filename)
    throw err
  }
}

async function persistBill(
  result: BillExtractionResult,
  meta: { model: string; costEur: number; inputTokens: number; outputTokens: number; durationMs: number },
  filename: string,
  mimeType: string
): Promise<Bill> {
  return Bill.create({
    type: result.type,
    supplier: result.supplier,
    customerName: result.customerName,
    podPdr: result.podPdr,
    periodStart: toDate(result.periodStart),
    periodEnd: toDate(result.periodEnd),
    consumption: result.consumption,
    consumptionUnit: result.consumptionUnit,
    totalAmount: result.totalAmount,
    dueDate: toDate(result.dueDate),
    invoiceNumber: result.invoiceNumber,
    rawExtraction: { ...result, _meta: meta },
    sourceFilePath: filename,
    sourceMimeType: mimeType,
    extractionModel: meta.model,
    extractionCostEur: meta.costEur,
  })
}

function toDate(iso: string | null): DateTime | null {
  if (!iso) return null
  const dt = DateTime.fromISO(iso)
  return dt.isValid ? dt : null
}
