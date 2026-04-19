import type { BillExtractor } from '@bolletta/shared'
import { GeminiBillExtractor, loadDefaultPrompt } from '#services/extractors/gemini-bill-extractor'

let override: BillExtractor | null = null
let cachedDefault: BillExtractor | null = null

export function setBillExtractor(extractor: BillExtractor | null): void {
  override = extractor
  if (extractor) cachedDefault = null
}

export async function getBillExtractor(): Promise<BillExtractor> {
  if (override) return override
  if (!cachedDefault) {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not set; cannot build default BillExtractor')
    }
    const { GoogleGenAI } = await import('@google/genai')
    const sdk = new GoogleGenAI({ apiKey })
    const prompt = await loadDefaultPrompt()
    cachedDefault = new GeminiBillExtractor({
      prompt,
      model: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
      client: {
        generateContent: async (req) => {
          const resp = await sdk.models.generateContent(req as any)
          return {
            text: resp.text ?? '',
            usageMetadata: {
              promptTokenCount: resp.usageMetadata?.promptTokenCount ?? 0,
              candidatesTokenCount: resp.usageMetadata?.candidatesTokenCount ?? 0,
            },
          }
        },
      },
    })
  }
  return cachedDefault
}
