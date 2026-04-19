import { createBillsApi, type BillsApi } from './createBillsApi'

export function useBillsApi(): BillsApi {
  const config = useRuntimeConfig()
  return createBillsApi(config.public.apiBase as string, $fetch as any)
}
