import { readFile } from 'node:fs/promises'
import type { HttpContext } from '@adonisjs/core/http'
import Bill from '#models/bill'
import { getBillExtractor } from '#services/bill_extractor_provider'
import { processUpload } from '#services/bill_service'
import {
  ALLOWED_MIMES,
  MAX_UPLOAD_BYTES,
  billPatchSchema,
} from '#validators/bill_validators'
import {
  ExtractionSchemaError,
  ModelCallError,
  NotABillError,
} from '#services/extractors/errors'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default class BillsController {
  async store({ request, response }: HttpContext) {
    const file = request.file('file')
    if (!file) {
      return response.badRequest(errBody('NO_FILE', 'Missing `file` field in multipart body'))
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return response.badRequest(
        errBody('FILE_TOO_LARGE', `File exceeds ${MAX_UPLOAD_BYTES} bytes`)
      )
    }
    const mime = detectMime(file)
    if (!ALLOWED_MIMES.has(mime)) {
      return response.badRequest(
        errBody('INVALID_MIME', `Mime type "${mime}" is not allowed`)
      )
    }
    if (!file.tmpPath) {
      return response.badRequest(errBody('NO_FILE', 'Uploaded file has no tmp path'))
    }
    const buffer = await readFile(file.tmpPath)

    const extractor = await getBillExtractor()
    try {
      const bill = await processUpload(extractor, { fileBuffer: buffer, mimeType: mime })
      return response.created({ data: bill.serialize() })
    } catch (err) {
      if (err instanceof NotABillError) {
        return response.status(422).send(errBody('NOT_A_BILL', err.message, { reason: err.reason }))
      }
      if (err instanceof ExtractionSchemaError) {
        return response
          .status(422)
          .send(errBody('EXTRACTION_FAILED', err.message, err.issues))
      }
      if (err instanceof ModelCallError) {
        return response.status(502).send(errBody('MODEL_ERROR', err.message))
      }
      throw err
    }
  }

  async index({ request, response }: HttpContext) {
    const qs = request.qs()
    const type = typeof qs.type === 'string' ? qs.type : undefined
    const supplier = typeof qs.supplier === 'string' ? qs.supplier : undefined
    const page = Math.max(1, Number.parseInt(qs.page ?? '1', 10) || 1)
    const perPage = Math.max(1, Math.min(100, Number.parseInt(qs.perPage ?? '20', 10) || 20))

    const query = Bill.query().orderBy('created_at', 'desc')
    if (type === 'electricity' || type === 'gas') {
      query.where('type', type)
    }
    if (supplier) {
      query.whereILike('supplier', `%${supplier}%`)
    }
    const paginator = await query.paginate(page, perPage)
    return response.ok({
      data: paginator.all().map((b) => b.serialize()),
      meta: {
        total: paginator.total,
        page: paginator.currentPage,
        perPage: paginator.perPage,
      },
    })
  }

  async show({ params, response }: HttpContext) {
    if (!UUID_RE.test(params.id)) {
      return response.badRequest(errBody('INVALID_ID', 'id must be a UUID'))
    }
    const bill = await Bill.find(params.id)
    if (!bill) return response.notFound(errBody('NOT_FOUND', 'Bill not found'))
    return response.ok({ data: bill.serialize() })
  }

  async update({ params, request, response }: HttpContext) {
    if (!UUID_RE.test(params.id)) {
      return response.badRequest(errBody('INVALID_ID', 'id must be a UUID'))
    }
    const parsed = billPatchSchema.safeParse(request.body())
    if (!parsed.success) {
      return response.badRequest(
        errBody('VALIDATION_FAILED', 'Invalid patch payload', parsed.error.issues)
      )
    }
    const bill = await Bill.find(params.id)
    if (!bill) return response.notFound(errBody('NOT_FOUND', 'Bill not found'))

    bill.merge(parsed.data as Partial<Bill>)
    await bill.save()
    return response.ok({ data: bill.serialize() })
  }

  async downloadRaw({ params, response }: HttpContext) {
    if (!UUID_RE.test(params.id)) {
      return response.badRequest(errBody('INVALID_ID', 'id must be a UUID'))
    }
    const bill = await Bill.find(params.id)
    if (!bill) return response.notFound(errBody('NOT_FOUND', 'Bill not found'))
    response.header('Content-Type', 'application/json')
    response.header(
      'Content-Disposition',
      `attachment; filename="bill-${bill.id}.json"`
    )
    return response.send(bill.rawExtraction)
  }
}

function detectMime(file: { type?: string; subtype?: string; headers?: Record<string, string> }): string {
  const full = file.type && file.subtype ? `${file.type}/${file.subtype}` : ''
  if (full && full !== '/') return full
  const header = file.headers?.['content-type']
  return (header ?? '').split(';')[0].trim()
}

function errBody(code: string, message: string, details?: unknown) {
  const error: Record<string, unknown> = { code, message }
  if (details !== undefined) error.details = details
  return { error }
}

