import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { billExtractionSchema, type BillExtractor } from '@bolletta/shared'
import { ExtractionSchemaError, ModelCallError, NotABillError } from './errors.js'
import { computeCostEur, GEMINI_2_5_FLASH_PRICING, type ModelPricing } from './pricing.js'

export interface GeminiGenerateRequest {
  model: string
  contents: unknown
  config: {
    responseMimeType: string
    responseSchema: unknown
  }
}

export interface GeminiGenerateResponse {
  text: string
  usageMetadata: {
    promptTokenCount: number
    candidatesTokenCount: number
  }
}

export interface GeminiClient {
  generateContent(req: GeminiGenerateRequest): Promise<GeminiGenerateResponse>
}

export interface ExtractorLogger {
  log(event: Record<string, unknown>): void
}

export const NOOP_LOGGER: ExtractorLogger = { log: () => {} }

export interface GeminiBillExtractorOptions {
  client: GeminiClient
  model?: string
  prompt: string
  logger?: ExtractorLogger
  pricing?: ModelPricing
  now?: () => number
}

export class GeminiBillExtractor implements BillExtractor {
  readonly #client: GeminiClient
  readonly #model: string
  readonly #prompt: string
  readonly #logger: ExtractorLogger
  readonly #pricing: ModelPricing
  readonly #now: () => number

  constructor(opts: GeminiBillExtractorOptions) {
    this.#client = opts.client
    this.#model = opts.model ?? 'gemini-2.5-flash'
    this.#prompt = opts.prompt
    this.#logger = opts.logger ?? NOOP_LOGGER
    this.#pricing = opts.pricing ?? GEMINI_2_5_FLASH_PRICING
    this.#now = opts.now ?? (() => Date.now())
  }

  async extract(input: { fileBuffer: Buffer; mimeType: string }) {
    const startedAt = this.#now()
    const sizeKb = Math.round(input.fileBuffer.byteLength / 1024)

    const request: GeminiGenerateRequest = {
      model: this.#model,
      contents: [
        {
          role: 'user',
          parts: [
            { text: this.#prompt },
            {
              inlineData: {
                mimeType: input.mimeType,
                data: input.fileBuffer.toString('base64'),
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: buildResponseSchema(),
      },
    }

    let response: GeminiGenerateResponse
    try {
      response = await this.#client.generateContent(request)
    } catch (err) {
      this.#logEvent({ mimeType: input.mimeType, sizeKb, startedAt, outcome: 'model_error' })
      throw new ModelCallError(
        `Gemini generateContent failed: ${err instanceof Error ? err.message : String(err)}`,
        err
      )
    }

    const durationMs = this.#now() - startedAt
    const inputTokens = response.usageMetadata.promptTokenCount
    const outputTokens = response.usageMetadata.candidatesTokenCount
    const costEur = computeCostEur(inputTokens, outputTokens, this.#pricing)

    let parsed: unknown
    try {
      parsed = JSON.parse(response.text)
    } catch (err) {
      this.#logEvent({
        mimeType: input.mimeType,
        sizeKb,
        durationMs,
        inputTokens,
        outputTokens,
        costEur,
        outcome: 'schema_error',
      })
      throw new ModelCallError('Gemini response is not valid JSON', err)
    }

    const envelope = parsed as { isBill?: unknown; reason?: unknown; extraction?: unknown }

    if (envelope.isBill === false) {
      this.#logEvent({
        mimeType: input.mimeType,
        sizeKb,
        durationMs,
        inputTokens,
        outputTokens,
        costEur,
        outcome: 'not_a_bill',
      })
      throw new NotABillError(
        typeof envelope.reason === 'string' && envelope.reason.length > 0
          ? envelope.reason
          : 'model classified input as not a bill'
      )
    }

    const validation = billExtractionSchema.safeParse(envelope.extraction)
    if (!validation.success) {
      this.#logEvent({
        mimeType: input.mimeType,
        sizeKb,
        durationMs,
        inputTokens,
        outputTokens,
        costEur,
        outcome: 'schema_error',
      })
      throw new ExtractionSchemaError(validation.error.issues)
    }

    this.#logEvent({
      mimeType: input.mimeType,
      sizeKb,
      durationMs,
      inputTokens,
      outputTokens,
      costEur,
      outcome: 'ok',
    })

    return {
      result: validation.data,
      meta: {
        model: this.#model,
        inputTokens,
        outputTokens,
        costEur,
        durationMs,
      },
    }
  }

  #logEvent(partial: Record<string, unknown>) {
    this.#logger.log({
      timestamp: new Date().toISOString(),
      model: this.#model,
      ...partial,
    })
  }
}

export async function loadDefaultPrompt(): Promise<string> {
  const here = dirname(fileURLToPath(import.meta.url))
  return readFile(join(here, 'prompts', 'extract-bill.md'), 'utf-8')
}

function buildResponseSchema(): unknown {
  // JSON Schema subset accepted by Gemini structured output.
  return {
    type: 'object',
    properties: {
      isBill: { type: 'boolean' },
      reason: { type: 'string', nullable: true },
      extraction: {
        type: 'object',
        nullable: true,
        properties: {
          type: { type: 'string', enum: ['electricity', 'gas'] },
          supplier: { type: 'string' },
          customerName: { type: 'string', nullable: true },
          podPdr: { type: 'string', nullable: true },
          periodStart: { type: 'string', nullable: true },
          periodEnd: { type: 'string', nullable: true },
          consumption: { type: 'number', nullable: true },
          consumptionUnit: { type: 'string', enum: ['kWh', 'Smc'], nullable: true },
          totalAmount: { type: 'number', nullable: true },
          dueDate: { type: 'string', nullable: true },
          invoiceNumber: { type: 'string', nullable: true },
          rawDetail: { type: 'object' },
        },
        required: ['type', 'supplier', 'rawDetail'],
      },
    },
    required: ['isBill', 'extraction'],
  }
}
