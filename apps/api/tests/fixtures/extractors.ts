import type { BillExtractionResult, BillExtractor } from '@bolletta/shared'

export interface FakeBillExtractorOptions {
  result?: BillExtractionResult
  meta?: {
    model?: string
    inputTokens?: number
    outputTokens?: number
    costEur?: number
    durationMs?: number
  }
  failWith?: Error
}

export const defaultFakeResult: BillExtractionResult = {
  type: 'electricity',
  supplier: 'A2A Energia',
  customerName: 'Mario Rossi',
  podPdr: 'IT001E12345678',
  periodStart: '2026-03-01',
  periodEnd: '2026-03-31',
  consumption: 245.7,
  consumptionUnit: 'kWh',
  totalAmount: 78.34,
  dueDate: '2026-04-20',
  invoiceNumber: '2026/0001234',
  rawDetail: { imposte: 18.59 },
}

export class FakeBillExtractor implements BillExtractor {
  readonly calls: Array<{ fileBuffer: Buffer; mimeType: string }> = []
  readonly #opts: FakeBillExtractorOptions

  constructor(opts: FakeBillExtractorOptions = {}) {
    this.#opts = opts
  }

  async extract(input: { fileBuffer: Buffer; mimeType: string }) {
    this.calls.push(input)
    if (this.#opts.failWith) throw this.#opts.failWith
    return {
      result: this.#opts.result ?? defaultFakeResult,
      meta: {
        model: this.#opts.meta?.model ?? 'fake-model',
        inputTokens: this.#opts.meta?.inputTokens ?? 100,
        outputTokens: this.#opts.meta?.outputTokens ?? 200,
        costEur: this.#opts.meta?.costEur ?? 0.0001,
        durationMs: this.#opts.meta?.durationMs ?? 10,
      },
    }
  }
}
