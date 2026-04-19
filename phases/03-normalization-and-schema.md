# Fase 03 — Normalizzazione dati + Zod schema condiviso

## Metadata
- **ID:** 03
- **Priorità:** critical
- **Dipende da:** 01
- **Produce per:** 04, 05, 06
- **Sezioni CONTRACTS rilevanti:** Interfacce condivise, Struttura cartelle

## Stato del mondo all'ingresso
- `packages/shared` è scaffold (Fase 01.7).
- Nessuna logica di parsing ancora scritta.

## Task

### 3.1 — Zod schema `billExtractionSchema`
**Comportamenti attesi:**
- Dato un oggetto valido conforme a `BillExtractionResult`, quando lo parso con lo schema, allora `success = true`.
- Dato un oggetto con `type` non in enum, allora fallisce con errore leggibile.
- Dato un oggetto con `periodStart` non ISO, allora fallisce.
- Dato un campo nullable, quando è `null`, allora passa la validazione.
- Lo schema esporta anche `billFormSchema` (uguale ma senza `rawDetail`, per la form frontend).

### 3.2 — `parseItalianDate(raw: string): string | null`
**Comportamenti attesi:**
- `"15/03/2026"` → `"2026-03-15"`
- `"15-03-2026"` → `"2026-03-15"`
- `"15.03.2026"` → `"2026-03-15"`
- `"15/3/26"` → `"2026-03-15"` (anno 2-cifre: >50 → 19xx, altrimenti 20xx)
- `"2026-03-15"` (già ISO) → `"2026-03-15"` (idempotente)
- `""`, `null`, `undefined`, `"n/d"` → `null`
- Data invalida (`"32/13/2026"`) → `null`

### 3.3 — `parseItalianNumber(raw: string): number | null`
**Comportamenti attesi:**
- `"1.234,56"` → `1234.56`
- `"1234,56"` → `1234.56`
- `"1234.56"` → `1234.56` (punto singolo = decimale, formato US passante)
- `"€ 123,45"` → `123.45` (strip valuta)
- `"1.234"` → `1234` (punto = migliaia quando no virgola)
- `""`, `null`, `"-"` → `null`
- Non numerico → `null`

### 3.4 — `detectBillType(extractedText: string): BillType | null`
**Comportamenti attesi:**
- Testo con "kWh" e "POD" → `'electricity'`
- Testo con "Smc" e "PDR" → `'gas'`
- Testo ambiguo → `null` (il modello deve decidere esplicitamente)

### 3.5 — Export barrel `packages/shared/src/index.ts`
**Comportamenti attesi:**
- `import { billExtractionSchema, billFormSchema, parseItalianDate, parseItalianNumber, type BillExtractionResult, type BillType } from '@bolletta/shared'` funziona da `apps/api` e `apps/web`.

## Deliverable
- [ ] `packages/shared/src/schema.ts` con `billExtractionSchema` e `billFormSchema`
- [ ] `packages/shared/src/normalize.ts` con `parseItalianDate`, `parseItalianNumber`, `detectBillType`
- [ ] `packages/shared/src/types.ts` con `BillType`, `ConsumptionUnit`, `BillExtractionResult`, `BillExtractor`
- [ ] Test unitari Vitest: ≥ 20 test totali (date, numeri, schema), tutti verdi
- [ ] Build `packages/shared` funzionante (`pnpm --filter shared build` se serve)

## Stato del mondo all'uscita
- Layer di normalizzazione deterministico e testato a fondo.
- Contratto Zod pronto per essere usato come structured output Gemini (Fase 04) e come validatore form (Fase 06).
