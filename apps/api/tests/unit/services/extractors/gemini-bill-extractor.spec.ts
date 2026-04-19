import { test } from '@japa/runner'
import {
  GeminiBillExtractor,
  type GeminiClient,
  type GeminiGenerateRequest,
  type GeminiGenerateResponse,
  type ExtractorLogger,
} from '#services/extractors/gemini-bill-extractor'
import {
  ExtractionSchemaError,
  ModelCallError,
  NotABillError,
} from '#services/extractors/errors'
import { computeCostEur, GEMINI_2_5_FLASH_PRICING } from '#services/extractors/pricing'

interface StubOpts {
  response?: Partial<GeminiGenerateResponse> | ((req: GeminiGenerateRequest) => GeminiGenerateResponse)
  throws?: Error
}

function stubClient(opts: StubOpts = {}) {
  const calls: GeminiGenerateRequest[] = []
  const client: GeminiClient = {
    async generateContent(req) {
      calls.push(req)
      if (opts.throws) throw opts.throws
      if (typeof opts.response === 'function') return opts.response(req)
      return {
        text: JSON.stringify(okEnvelope()),
        usageMetadata: { promptTokenCount: 1000, candidatesTokenCount: 500 },
        ...(opts.response ?? {}),
      } as GeminiGenerateResponse
    },
  }
  return { client, calls }
}

function okEnvelope() {
  return {
    isBill: true,
    reason: null,
    extraction: {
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
    },
  }
}

function captureLogger() {
  const events: Record<string, unknown>[] = []
  const logger: ExtractorLogger = { log: (e) => events.push(e) }
  return { logger, events }
}

test.group('GeminiBillExtractor', () => {
  test('should call SDK with inlineData for image/jpeg', async ({ assert }) => {
    const { client, calls } = stubClient()
    const extractor = new GeminiBillExtractor({ client, prompt: 'PROMPT' })

    await extractor.extract({ fileBuffer: Buffer.from('fakejpeg'), mimeType: 'image/jpeg' })

    assert.lengthOf(calls, 1)
    const parts = (calls[0].contents as Array<{ parts: Array<Record<string, unknown>> }>)[0].parts
    const inline = parts.find((p) => 'inlineData' in p) as {
      inlineData: { mimeType: string; data: string }
    }
    assert.exists(inline)
    assert.equal(inline.inlineData.mimeType, 'image/jpeg')
    assert.equal(Buffer.from(inline.inlineData.data, 'base64').toString(), 'fakejpeg')
    assert.equal(calls[0].config.responseMimeType, 'application/json')
  })

  test('should call SDK with inlineData for application/pdf', async ({ assert }) => {
    const { client, calls } = stubClient()
    const extractor = new GeminiBillExtractor({ client, prompt: 'PROMPT' })

    await extractor.extract({ fileBuffer: Buffer.from('%PDF-1.7'), mimeType: 'application/pdf' })

    const parts = (calls[0].contents as Array<{ parts: Array<Record<string, unknown>> }>)[0].parts
    const inline = parts.find((p) => 'inlineData' in p) as {
      inlineData: { mimeType: string }
    }
    assert.equal(inline.inlineData.mimeType, 'application/pdf')
  })

  test('should compute costEur from token usage and pricing', async ({ assert }) => {
    const { client } = stubClient({
      response: {
        text: JSON.stringify(okEnvelope()),
        usageMetadata: { promptTokenCount: 2000, candidatesTokenCount: 800 },
      },
    })
    const extractor = new GeminiBillExtractor({ client, prompt: 'PROMPT' })

    const { meta } = await extractor.extract({
      fileBuffer: Buffer.from('x'),
      mimeType: 'application/pdf',
    })

    const expected = computeCostEur(2000, 800, GEMINI_2_5_FLASH_PRICING)
    assert.equal(meta.inputTokens, 2000)
    assert.equal(meta.outputTokens, 800)
    assert.closeTo(meta.costEur, expected, 1e-9)
    assert.equal(meta.model, 'gemini-2.5-flash')
  })

  test('should return validated result on happy path', async ({ assert }) => {
    const { client } = stubClient()
    const extractor = new GeminiBillExtractor({ client, prompt: 'PROMPT' })

    const { result } = await extractor.extract({
      fileBuffer: Buffer.from('x'),
      mimeType: 'application/pdf',
    })

    assert.equal(result.type, 'electricity')
    assert.equal(result.supplier, 'A2A Energia')
    assert.equal(result.consumption, 245.7)
    assert.deepEqual(result.rawDetail, { imposte: 18.59 })
  })

  test('should throw ExtractionSchemaError on invalid schema response', async ({ assert }) => {
    const bad = {
      isBill: true,
      reason: null,
      extraction: {
        type: 'water',
        supplier: '',
        rawDetail: {},
      },
    }
    const { client } = stubClient({
      response: {
        text: JSON.stringify(bad),
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 10 },
      },
    })
    const extractor = new GeminiBillExtractor({ client, prompt: 'PROMPT' })

    await assert.rejects(
      () => extractor.extract({ fileBuffer: Buffer.from('x'), mimeType: 'application/pdf' }),
      ExtractionSchemaError as unknown as RegExp
    )
  })

  test('should throw NotABillError when model returns isBill=false', async ({ assert }) => {
    const { client } = stubClient({
      response: {
        text: JSON.stringify({
          isBill: false,
          reason: 'ricevuta supermercato',
          extraction: null,
        }),
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 },
      },
    })
    const { logger, events } = captureLogger()
    const extractor = new GeminiBillExtractor({ client, prompt: 'PROMPT', logger })

    try {
      await extractor.extract({ fileBuffer: Buffer.from('x'), mimeType: 'image/png' })
      assert.fail('expected NotABillError')
    } catch (err) {
      assert.instanceOf(err, NotABillError)
      assert.equal((err as NotABillError).reason, 'ricevuta supermercato')
    }
    assert.equal(events.at(-1)?.outcome, 'not_a_bill')
  })

  test('should propagate model errors with context', async ({ assert }) => {
    const original = new Error('upstream 503')
    const { client } = stubClient({ throws: original })
    const { logger, events } = captureLogger()
    const extractor = new GeminiBillExtractor({ client, prompt: 'PROMPT', logger })

    try {
      await extractor.extract({ fileBuffer: Buffer.from('x'), mimeType: 'application/pdf' })
      assert.fail('expected ModelCallError')
    } catch (err) {
      assert.instanceOf(err, ModelCallError)
      assert.match((err as Error).message, /upstream 503/)
      assert.equal((err as ModelCallError).cause, original)
    }
    assert.equal(events.at(-1)?.outcome, 'model_error')
  })

  test('should emit structured log on success', async ({ assert }) => {
    const { client } = stubClient()
    const { logger, events } = captureLogger()
    const extractor = new GeminiBillExtractor({
      client,
      prompt: 'PROMPT',
      logger,
      now: (() => {
        let t = 1_000
        return () => (t += 250)
      })(),
    })

    await extractor.extract({ fileBuffer: Buffer.alloc(2048), mimeType: 'application/pdf' })

    assert.lengthOf(events, 1)
    const ev = events[0]
    assert.equal(ev.outcome, 'ok')
    assert.equal(ev.model, 'gemini-2.5-flash')
    assert.equal(ev.mimeType, 'application/pdf')
    assert.equal(ev.sizeKb, 2)
    assert.equal(ev.inputTokens, 1000)
    assert.equal(ev.outputTokens, 500)
    assert.isNumber(ev.durationMs)
    assert.isString(ev.timestamp)
  })
})
