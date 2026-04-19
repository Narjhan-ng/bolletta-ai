import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'bills'

  async up() {
    this.schema.raw('CREATE EXTENSION IF NOT EXISTS "pgcrypto"')

    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))
      table.text('type').notNullable().checkIn(['electricity', 'gas'], 'bills_type_check')
      table.text('supplier').notNullable()
      table.text('customer_name').nullable()
      table.text('pod_pdr').nullable()
      table.date('period_start').nullable()
      table.date('period_end').nullable()
      table.decimal('consumption', 14, 3).nullable()
      table.text('consumption_unit').nullable()
      table.decimal('total_amount', 12, 2).nullable()
      table.date('due_date').nullable()
      table.text('invoice_number').nullable()
      table.jsonb('raw_extraction').notNullable()
      table.text('source_file_path').notNullable()
      table.text('source_mime_type').notNullable()
      table.text('extraction_model').notNullable()
      table.decimal('extraction_cost_eur', 10, 6).notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.index(['type'], 'bills_type_index')
      table.index(['supplier'], 'bills_supplier_index')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
