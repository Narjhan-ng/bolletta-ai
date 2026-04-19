import { DateTime } from 'luxon'
import { BaseModel, beforeCreate, column } from '@adonisjs/lucid/orm'
import { randomUUID } from 'node:crypto'

export type BillType = 'electricity' | 'gas'
export type ConsumptionUnit = 'kWh' | 'Smc'

export default class Bill extends BaseModel {
  static table = 'bills'
  static selfAssignPrimaryKey = true

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare type: BillType

  @column()
  declare supplier: string

  @column()
  declare customerName: string | null

  @column()
  declare podPdr: string | null

  @column.date()
  declare periodStart: DateTime | null

  @column.date()
  declare periodEnd: DateTime | null

  @column({ consume: (v) => (v === null || v === undefined ? null : Number(v)) })
  declare consumption: number | null

  @column()
  declare consumptionUnit: ConsumptionUnit | null

  @column({ consume: (v) => (v === null || v === undefined ? null : Number(v)) })
  declare totalAmount: number | null

  @column.date()
  declare dueDate: DateTime | null

  @column()
  declare invoiceNumber: string | null

  @column({
    prepare: (value: unknown) => (value === null || value === undefined ? value : JSON.stringify(value)),
  })
  declare rawExtraction: Record<string, unknown>

  @column()
  declare sourceFilePath: string

  @column()
  declare sourceMimeType: string

  @column()
  declare extractionModel: string

  @column({ consume: (v) => (v === null || v === undefined ? v : Number(v)) })
  declare extractionCostEur: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @beforeCreate()
  static assignUuid(bill: Bill) {
    if (!bill.id) bill.id = randomUUID()
  }
}
