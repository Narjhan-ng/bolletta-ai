export type BillType = 'electricity' | 'gas'
export type ConsumptionUnit = 'kWh' | 'Smc'

export interface BillExtractionResult {
  type: BillType
  supplier: string
  customerName: string | null
  podPdr: string | null
  periodStart: string | null
  periodEnd: string | null
  consumption: number | null
  consumptionUnit: ConsumptionUnit | null
  totalAmount: number | null
  dueDate: string | null
  invoiceNumber: string | null
  rawDetail: Record<string, unknown>
}

export interface BillExtractor {
  extract(input: {
    fileBuffer: Buffer
    mimeType: string
  }): Promise<{
    result: BillExtractionResult
    meta: {
      model: string
      inputTokens: number
      outputTokens: number
      costEur: number
      durationMs: number
    }
  }>
}
