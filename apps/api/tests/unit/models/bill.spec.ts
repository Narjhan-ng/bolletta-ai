import { test } from '@japa/runner'
import Bill from '#models/bill'

test.group('Bill model', (group) => {
  group.each.setup(async () => {
    await Bill.truncate(true)
  })

  const minimumPayload = {
    type: 'electricity' as const,
    supplier: 'A2A Energia',
    rawExtraction: { raw: 'sample' },
    sourceFilePath: 'storage/bills/abc.pdf',
    sourceMimeType: 'application/pdf',
    extractionModel: 'gemini-2.5-flash',
    extractionCostEur: 0.000123,
  }

  test('should create bill with minimum required fields', async ({ assert }) => {
    const bill = await Bill.create(minimumPayload)

    assert.isString(bill.id)
    assert.match(bill.id, /^[0-9a-f-]{36}$/)
    assert.equal(bill.type, 'electricity')
    assert.equal(bill.supplier, 'A2A Energia')
    assert.exists(bill.createdAt)
    assert.exists(bill.updatedAt)

    const fetched = await Bill.findOrFail(bill.id)
    assert.equal(fetched.podPdr, null)
    assert.equal(fetched.sourceFilePath, 'storage/bills/abc.pdf')
  })

  test('should reject invalid type via DB constraint', async ({ assert }) => {
    await assert.rejects(
      () => Bill.create({ ...minimumPayload, type: 'water' as unknown as 'electricity' }),
      /bills_type_check|check constraint/i
    )
  })

  test('should store and retrieve raw_extraction as object', async ({ assert }) => {
    const raw = { total: 123.45, lines: [{ code: 'A' }, { code: 'B' }] }
    const created = await Bill.create({ ...minimumPayload, rawExtraction: raw })

    const fetched = await Bill.findOrFail(created.id)
    assert.deepEqual(fetched.rawExtraction, raw)
    assert.isObject(fetched.rawExtraction)
  })

  test('should bump updated_at on save', async ({ assert }) => {
    const bill = await Bill.create(minimumPayload)
    const firstUpdate = bill.updatedAt.toMillis()

    await new Promise((resolve) => setTimeout(resolve, 50))
    bill.supplier = 'Loomen'
    await bill.save()

    assert.isAbove(bill.updatedAt.toMillis(), firstUpdate)
  })
})
