# Fase 05 — API bills

## Metadata
- **ID:** 05
- **Priorità:** critical
- **Dipende da:** 02, 03, 04
- **Produce per:** 06, 07
- **Sezioni CONTRACTS rilevanti:** API conventions, Endpoint, Validazione upload, Schema DB

## Stato del mondo all'ingresso
- Model `Bill` + migration applicata.
- `BillExtractor` disponibile (implementazione reale + fake).
- Zod schema condiviso disponibile.

## Task

### 5.1 — Routing e controller scaffolding
**Comportamenti attesi:**
- Dato `start/routes.ts`, allora registra i 5 endpoint sotto `/api/v1/bills` con prefix e gruppo.
- Controller `BillsController` con metodi `store`, `index`, `show`, `update`, `downloadRaw`.

### 5.2 — POST /api/v1/bills (upload + estrazione)
**Comportamenti attesi:**
- Data una richiesta `multipart/form-data` con campo `file` valido (pdf/jpeg/png/webp ≤ 10MB), quando chiamo, allora:
  1. Il file è salvato in `storage/bills/{uuid}.{ext}`.
  2. `BillExtractor.extract` è chiamato con buffer + mime.
  3. Il risultato normalizzato è persistito in `bills` (campi-vetrina + `raw_extraction` jsonb + metadata costi).
  4. Risponde `201 { data: Bill }`.
- Dato un file con mime non in whitelist, allora `400 { error: { code: 'INVALID_MIME', ... } }` e nessun file salvato.
- Dato un file > 10MB, allora `400 { error: { code: 'FILE_TOO_LARGE', ... } }`.
- Dato un file corrotto o non-bolletta (throw `NotABillError`), allora `422 { error: { code: 'NOT_A_BILL', ... } }` e il file viene rimosso dallo storage (no record parziale).
- Dato un errore schema del modello, allora `422 { error: { code: 'EXTRACTION_FAILED', details: [...] } }` e il file viene rimosso.
- La DI di `BillExtractor` permette ai test di iniettare `FakeBillExtractor`.

### 5.3 — GET /api/v1/bills (lista con filtri)
**Comportamenti attesi:**
- Dato nessun filtro, allora ritorna tutte le bollette ordinate `created_at desc` con paginazione (default `perPage=20`).
- Dato `?type=electricity`, filtra per tipo.
- Dato `?supplier=A2A`, filtra case-insensitive con `ILIKE`.
- Dato `?type=gas&supplier=Loomen`, combina i filtri (AND).
- Response: `{ data: Bill[], meta: { total, page, perPage } }`.

### 5.4 — GET /api/v1/bills/:id
**Comportamenti attesi:**
- Dato un UUID esistente, ritorna `{ data: Bill }` con `raw_extraction` incluso.
- Dato un UUID inesistente, `404 { error: { code: 'NOT_FOUND' } }`.
- Dato un id non-UUID, `400 { error: { code: 'INVALID_ID' } }`.

### 5.5 — PATCH /api/v1/bills/:id
**Comportamenti attesi:**
- Dato un body parziale valido contro `billFormSchema`, aggiorna solo i campi forniti e ritorna `{ data: Bill }`.
- Dato un body con campo non in schema, ignora o rifiuta (scelta: rifiuta `400`).
- Dato un UUID inesistente, `404`.
- NON permette di modificare `raw_extraction`, `source_file_path`, metadata costi.

### 5.6 — GET /api/v1/bills/:id/raw
**Comportamenti attesi:**
- Dato un id valido, risponde con header `Content-Type: application/json`, `Content-Disposition: attachment; filename="bill-{id}.json"`, body = `raw_extraction`.
- Dato un id inesistente, `404`.

### 5.7 — Integration test con `FakeBillExtractor`
**Comportamenti attesi (test):**
- Happy path upload → record creato con tutti i campi-vetrina.
- Upload file invalid mime → 400.
- Upload file oversize → 400.
- Fake extractor throwa `NotABillError` → 422, file rimosso.
- Lista paginata con filtri combinati.
- PATCH aggiorna solo campi permessi.
- Download raw ritorna il jsonb completo.

## Deliverable
- [ ] `start/routes.ts` aggiornato
- [ ] `app/controllers/bills_controller.ts`
- [ ] `app/validators/bill_validators.ts` (upload + patch)
- [ ] `app/services/bill_service.ts` (orchestrazione upload/extract/save/rollback)
- [ ] Container bindings per `BillExtractor`
- [ ] `tests/functional/bills.spec.ts` con ≥ 10 test verdi

## Stato del mondo all'uscita
- API completa e testata end-to-end con extractor fake.
- Frontend può iniziare a consumare (Fase 06).
