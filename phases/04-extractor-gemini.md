# Fase 04 — Estrattore Gemini dietro interfaccia

## Metadata
- **ID:** 04
- **Priorità:** critical
- **Dipende da:** 03
- **Produce per:** 05
- **Sezioni CONTRACTS rilevanti:** Interfacce condivise (`BillExtractor`), Variabili ambiente, Dipendenze chiave

## Stato del mondo all'ingresso
- `@bolletta/shared` esporta `BillExtractor`, `BillExtractionResult`, `billExtractionSchema`.
- `apps/api` configurata, Japa runner attivo.

## Task

### 4.1 — Interfaccia `BillExtractor` e modulo `app/services/extractors`
**Comportamenti attesi:**
- Dato il tipo importato da shared, quando implemento una classe `class FooExtractor implements BillExtractor`, allora TypeScript richiede il metodo `extract`.

### 4.2 — `GeminiBillExtractor`
**Comportamenti attesi:**
- Dato un buffer PDF e `mimeType='application/pdf'`, quando chiamo `extract`, allora invoca `@google/genai` passando il file inline con `responseSchema = billExtractionSchema` (come JSON Schema equivalente).
- Dato un buffer JPEG/PNG/WebP, quando chiamo `extract`, allora viene passato come `inlineData` con il mime corretto.
- Data una risposta valida del modello, allora `result` rispetta `BillExtractionResult` (validato con Zod) e `meta` contiene token in/out, model, durata, costEur.
- Dato `costEur`, quando calcolato, allora usa costanti di pricing del modello (`PRICE_INPUT_PER_1K`, `PRICE_OUTPUT_PER_1K`) moltiplicate per i token reali.
- Data una risposta che fallisce la validazione Zod, allora throw `ExtractionSchemaError` con dettaglio degli issue.
- Dato un file non riconosciuto come bolletta, allora il modello restituisce uno schema ad hoc con `isBill: false` → l'extractor throwa `NotABillError` (da definire nel prompt di sistema).

### 4.3 — Prompt di sistema
**Comportamenti attesi:**
- Il prompt è caricato da `app/services/extractors/prompts/extract-bill.md` (testo puro, versionato).
- Il prompt istruisce: formato date italiano → ISO, POD vs PDR, decimali virgola vs punto, `rawDetail` deve contenere voci di costo, componenti tariffarie, imposte quando presenti.
- Il prompt include 1 esempio few-shot per luce e 1 per gas (se non appesantisce troppo).

### 4.4 — Logging strutturato
**Comportamenti attesi:**
- Ogni chiamata a `extract` produce un log JSON con: `timestamp`, `model`, `mimeType`, `sizeKb`, `durationMs`, `inputTokens`, `outputTokens`, `costEur`, `outcome` (`ok`/`schema_error`/`not_a_bill`/`model_error`).
- Il logger è iniettabile (test usano logger no-op).

### 4.5 — Test con SDK mockato
**Comportamenti attesi:**
- `FakeBillExtractor` (implementazione test) fornita da `tests/fixtures/extractors.ts` per usarla nella Fase 05.
- Test `GeminiBillExtractor`:
  - `should call SDK with inlineData for image`
  - `should call SDK with pdf part for application/pdf`
  - `should compute costEur from token usage`
  - `should throw ExtractionSchemaError on invalid schema response`
  - `should throw NotABillError when model returns isBill=false`
  - `should propagate model errors with context`

## Deliverable
- [ ] `app/services/extractors/bill-extractor.ts` (tipo re-esportato da shared)
- [ ] `app/services/extractors/gemini-bill-extractor.ts`
- [ ] `app/services/extractors/prompts/extract-bill.md`
- [ ] `app/services/extractors/errors.ts` (`ExtractionSchemaError`, `NotABillError`)
- [ ] `app/services/extractors/pricing.ts` (costanti pricing Gemini)
- [ ] `tests/fixtures/extractors.ts` con `FakeBillExtractor`
- [ ] Test unitari (≥ 6) verdi con SDK mockato

## Stato del mondo all'uscita
- Estrattore AI funzionante, testato in isolamento, pluggabile via DI.
- Costanti di costo centralizzate (per discorso budget nel README).
