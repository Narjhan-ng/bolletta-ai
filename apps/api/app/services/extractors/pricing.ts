export interface ModelPricing {
  inputPer1k: number
  outputPer1k: number
  usdToEur: number
}

export const GEMINI_2_5_FLASH_PRICING: ModelPricing = {
  inputPer1k: 0.0003,
  outputPer1k: 0.0025,
  usdToEur: 0.92,
}

export function computeCostEur(
  inputTokens: number,
  outputTokens: number,
  pricing: ModelPricing
): number {
  const usd =
    (inputTokens / 1000) * pricing.inputPer1k + (outputTokens / 1000) * pricing.outputPer1k
  return usd * pricing.usdToEur
}
