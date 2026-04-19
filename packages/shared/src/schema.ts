import { z } from 'zod'

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'must be ISO 8601 YYYY-MM-DD')

const billTypeEnum = z.enum(['electricity', 'gas'])
const consumptionUnitEnum = z.enum(['kWh', 'Smc'])

const baseShape = {
  type: billTypeEnum,
  supplier: z.string().min(1),
  customerName: z.string().min(1).nullable(),
  podPdr: z.string().min(1).nullable(),
  periodStart: isoDate.nullable(),
  periodEnd: isoDate.nullable(),
  consumption: z.number().nullable(),
  consumptionUnit: consumptionUnitEnum.nullable(),
  totalAmount: z.number().nullable(),
  dueDate: isoDate.nullable(),
  invoiceNumber: z.string().min(1).nullable(),
}

export const billFormSchema = z.object(baseShape)

export const billExtractionSchema = z.object({
  ...baseShape,
  rawDetail: z.record(z.unknown()),
})

export type BillExtractionInput = z.infer<typeof billExtractionSchema>
export type BillFormInput = z.infer<typeof billFormSchema>
