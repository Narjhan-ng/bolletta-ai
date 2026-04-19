import { test } from '@japa/runner'
import { writeFile, unlink, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import testUtils from '@adonisjs/core/services/test_utils'
import app from '@adonisjs/core/services/app'
import Bill from '#models/bill'
import { setBillExtractor } from '#services/bill_extractor_provider'
import { NotABillError, ExtractionSchemaError } from '#services/extractors/errors'
import { FakeBillExtractor, defaultFakeResult } from '#tests/fixtures/extractors'
import type { BillExtractionResult } from '@bolletta/shared'

/** Minimal but valid-enough payloads so file-type/Adonis accept the mime. */
const PDF_BYTES = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n')
const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x62, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
])

async function writeTmp(name: string, bytes: Buffer): Promise<string> {
  const dir = join(tmpdir(), 'bolletta-tests')
  await mkdir(dir, { recursive: true })
  const path = join(dir, `${randomUUID()}-${name}`)
  await writeFile(path, bytes)
  return path
}

test.group('bills API', (group) => {
  group.setup(async () => {
    await Bill.truncate(true)
  })
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(async () => {
    const dir = app.makePath('storage/bills')
    const { rm } = await import('node:fs/promises')
    await rm(dir, { recursive: true, force: true })
  })
  group.each.setup(() => {
    const fake = new FakeBillExtractor()
    setBillExtractor(fake)
    return () => setBillExtractor(null)
  })

  /* ─── POST /api/v1/bills ──────────────────────────────────────────── */

  test('should create bill when pdf upload is valid', async ({ client, assert }) => {
    const path = await writeTmp('bolletta.pdf', PDF_BYTES)

    const res = await client.post('/api/v1/bills').file('file', path)

    res.assertStatus(201)
    const body = res.body()
    assert.exists(body.data)
    assert.equal(body.data.supplier, defaultFakeResult.supplier)
    assert.equal(body.data.type, defaultFakeResult.type)
    assert.equal(body.data.podPdr, defaultFakeResult.podPdr)
    assert.equal(body.data.totalAmount, defaultFakeResult.totalAmount)
    assert.equal(body.data.extractionModel, 'fake-model')
    assert.isString(body.data.sourceFilePath)

    const storedPath = app.makePath('storage/bills', body.data.sourceFilePath)
    assert.isTrue(existsSync(storedPath), `expected stored file at ${storedPath}`)

    await unlink(path).catch(() => {})
  })

  test('should persist bill row with raw_extraction jsonb', async ({ client, assert }) => {
    const path = await writeTmp('bolletta.pdf', PDF_BYTES)

    const res = await client.post('/api/v1/bills').file('file', path)

    res.assertStatus(201)
    const id = res.body().data.id
    const bill = await Bill.findOrFail(id)
    assert.deepEqual(bill.rawExtraction, {
      ...defaultFakeResult,
      _meta: {
        model: 'fake-model',
        inputTokens: 100,
        outputTokens: 200,
        costEur: 0.0001,
        durationMs: 10,
      },
    })
    assert.equal(bill.extractionCostEur, 0.0001)
  })

  test('should reject upload with invalid mime', async ({ client, assert }) => {
    const path = await writeTmp('evil.txt', Buffer.from('just plain text'))

    const res = await client.post('/api/v1/bills').file('file', path)

    res.assertStatus(400)
    assert.equal(res.body().error.code, 'INVALID_MIME')
  })

  test('should reject upload over 10MB', async ({ client, assert }) => {
    const big = Buffer.alloc(11 * 1024 * 1024, 0)
    big.set(PDF_BYTES, 0)
    const path = await writeTmp('big.pdf', big)

    const res = await client.post('/api/v1/bills').file('file', path)

    res.assertStatus(400)
    assert.equal(res.body().error.code, 'FILE_TOO_LARGE')
  })

  test('should return 400 when no file field is attached', async ({ client, assert }) => {
    const res = await client.post('/api/v1/bills')
    res.assertStatus(400)
    assert.equal(res.body().error.code, 'NO_FILE')
  })

  test('should return 422 and delete file when extractor throws NotABillError', async ({
    client,
    assert,
  }) => {
    setBillExtractor(new FakeBillExtractor({ failWith: new NotABillError('not a bill') }))
    const path = await writeTmp('scan.pdf', PDF_BYTES)

    const res = await client.post('/api/v1/bills').file('file', path)

    res.assertStatus(422)
    assert.equal(res.body().error.code, 'NOT_A_BILL')
    assert.equal(await Bill.query().count('* as total').firstOrFail().then((r) => Number((r as any).$extras.total)), 0)

    const storageDir = app.makePath('storage/bills')
    const entries = existsSync(storageDir)
      ? (await import('node:fs/promises')).readdir(storageDir)
      : Promise.resolve([])
    const files = await entries
    assert.equal(files.length, 0, `expected no leftover files, got: ${files.join(',')}`)
  })

  test('should return 422 when extractor throws ExtractionSchemaError', async ({
    client,
    assert,
  }) => {
    setBillExtractor(
      new FakeBillExtractor({
        failWith: new ExtractionSchemaError([
          { code: 'custom', message: 'bad', path: ['supplier'] } as any,
        ]),
      })
    )
    const path = await writeTmp('scan.pdf', PDF_BYTES)

    const res = await client.post('/api/v1/bills').file('file', path)

    res.assertStatus(422)
    assert.equal(res.body().error.code, 'EXTRACTION_FAILED')
    assert.isArray(res.body().error.details)
  })

  /* ─── GET /api/v1/bills ───────────────────────────────────────────── */

  test('should list bills with default pagination', async ({ client, assert }) => {
    await seed(3, { supplier: 'A2A Energia', type: 'electricity' })
    const res = await client.get('/api/v1/bills')
    res.assertStatus(200)
    const body = res.body()
    assert.equal(body.meta.total, 3)
    assert.equal(body.meta.page, 1)
    assert.equal(body.meta.perPage, 20)
    assert.lengthOf(body.data, 3)
  })

  test('should filter list by type', async ({ client, assert }) => {
    await seed(2, { supplier: 'A2A Energia', type: 'electricity' })
    await seed(1, { supplier: 'Loomen', type: 'gas' })
    const res = await client.get('/api/v1/bills?type=gas')
    res.assertStatus(200)
    assert.equal(res.body().meta.total, 1)
    assert.equal(res.body().data[0].type, 'gas')
  })

  test('should filter by supplier case-insensitive ILIKE', async ({ client, assert }) => {
    await seed(1, { supplier: 'A2A Energia', type: 'electricity' })
    await seed(1, { supplier: 'Loomen SpA', type: 'gas' })
    const res = await client.get('/api/v1/bills?supplier=loomen')
    res.assertStatus(200)
    assert.equal(res.body().meta.total, 1)
    assert.equal(res.body().data[0].supplier, 'Loomen SpA')
  })

  test('should combine type and supplier filters (AND)', async ({ client, assert }) => {
    await seed(1, { supplier: 'A2A Energia', type: 'electricity' })
    await seed(1, { supplier: 'A2A Energia', type: 'gas' })
    await seed(1, { supplier: 'Loomen', type: 'gas' })
    const res = await client.get('/api/v1/bills?type=gas&supplier=A2A')
    res.assertStatus(200)
    assert.equal(res.body().meta.total, 1)
    assert.equal(res.body().data[0].supplier, 'A2A Energia')
    assert.equal(res.body().data[0].type, 'gas')
  })

  /* ─── GET /api/v1/bills/:id ──────────────────────────────────────── */

  test('should return bill detail by id', async ({ client, assert }) => {
    const [bill] = await seed(1, { supplier: 'A2A Energia', type: 'electricity' })
    const res = await client.get(`/api/v1/bills/${bill.id}`)
    res.assertStatus(200)
    assert.equal(res.body().data.id, bill.id)
    assert.exists(res.body().data.rawExtraction)
  })

  test('should return 404 for unknown uuid', async ({ client, assert }) => {
    const res = await client.get(`/api/v1/bills/00000000-0000-0000-0000-000000000000`)
    res.assertStatus(404)
    assert.equal(res.body().error.code, 'NOT_FOUND')
  })

  test('should return 400 for non-uuid id', async ({ client, assert }) => {
    const res = await client.get('/api/v1/bills/not-a-uuid')
    res.assertStatus(400)
    assert.equal(res.body().error.code, 'INVALID_ID')
  })

  /* ─── PATCH /api/v1/bills/:id ────────────────────────────────────── */

  test('should patch allowed fields only', async ({ client, assert }) => {
    const [bill] = await seed(1, { supplier: 'Old Supplier', type: 'electricity' })
    const res = await client
      .patch(`/api/v1/bills/${bill.id}`)
      .json({ supplier: 'New Supplier', totalAmount: 99.9 })
    res.assertStatus(200)
    assert.equal(res.body().data.supplier, 'New Supplier')
    assert.equal(res.body().data.totalAmount, 99.9)
  })

  test('should reject patch with disallowed fields', async ({ client, assert }) => {
    const [bill] = await seed(1, { supplier: 'X', type: 'electricity' })
    const res = await client
      .patch(`/api/v1/bills/${bill.id}`)
      .json({ rawExtraction: { hacked: true } })
    res.assertStatus(400)
    assert.equal(res.body().error.code, 'VALIDATION_FAILED')
  })

  test('should return 404 when patching unknown id', async ({ client, assert }) => {
    const res = await client
      .patch('/api/v1/bills/00000000-0000-0000-0000-000000000000')
      .json({ supplier: 'x' })
    res.assertStatus(404)
    assert.equal(res.body().error.code, 'NOT_FOUND')
  })

  /* ─── GET /api/v1/bills/:id/raw ──────────────────────────────────── */

  test('should download raw_extraction as json attachment', async ({ client, assert }) => {
    const [bill] = await seed(1, { supplier: 'X', type: 'electricity' })
    const res = await client.get(`/api/v1/bills/${bill.id}/raw`)
    res.assertStatus(200)
    const ct = res.header('content-type') || ''
    assert.isTrue(ct.includes('application/json'))
    const cd = res.header('content-disposition') || ''
    assert.isTrue(cd.includes('attachment'))
    assert.isTrue(cd.includes(`bill-${bill.id}.json`))
    assert.deepEqual(res.body(), bill.rawExtraction)
  })

  test('should return 404 on raw download for unknown id', async ({ client }) => {
    const res = await client.get('/api/v1/bills/00000000-0000-0000-0000-000000000000/raw')
    res.assertStatus(404)
  })
})

/** Helpers */

async function seed(
  count: number,
  overrides: Partial<BillExtractionResult> = {}
): Promise<Bill[]> {
  const out: Bill[] = []
  const dir = app.makePath('storage/bills')
  await mkdir(dir, { recursive: true })
  for (let i = 0; i < count; i++) {
    const id = randomUUID()
    const filename = `${id}.pdf`
    await writeFile(join(dir, filename), PDF_BYTES)
    const b = await Bill.create({
      type: (overrides.type as any) ?? 'electricity',
      supplier: overrides.supplier ?? `Supplier ${i}`,
      customerName: overrides.customerName ?? 'Mario Rossi',
      podPdr: overrides.podPdr ?? null,
      periodStart: null,
      periodEnd: null,
      consumption: overrides.consumption ?? null,
      consumptionUnit: overrides.consumptionUnit ?? null,
      totalAmount: overrides.totalAmount ?? 10 + i,
      dueDate: null,
      invoiceNumber: overrides.invoiceNumber ?? null,
      rawExtraction: { ...defaultFakeResult, ...overrides },
      sourceFilePath: filename,
      sourceMimeType: 'application/pdf',
      extractionModel: 'fake-model',
      extractionCostEur: 0.0001,
    })
    out.push(b)
  }
  return out
}

