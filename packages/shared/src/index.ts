export type {
  BillType,
  ConsumptionUnit,
  BillExtractionResult,
  BillExtractor,
} from './types.js'

export {
  billExtractionSchema,
  billFormSchema,
  type BillExtractionInput,
  type BillFormInput,
} from './schema.js'

export {
  parseItalianDate,
  parseItalianNumber,
  detectBillType,
} from './normalize.js'
