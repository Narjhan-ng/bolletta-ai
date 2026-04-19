# CONTRACTS

Contratti cross-fase. Modifiche vanno approvate e registrate nel changelog.

## Changelog
- **2026-04-14** — v1.0 — Contratti iniziali da PROJECT.md
- **2026-04-15** — v1.1 — Fase 01: aggiornate versioni effettive installate dal CLI ufficiale. AdonisJS core ^6.18 (slim kit, no auth), Nuxt ^4.4, Tailwind ^4.2, Japa runner ^4, Vitest ^4. DB setup rinviato a Fase 02; in dev locale supportati sia Docker che Postgres nativo Windows.
- **2026-04-15** — v1.2 — Fase 04: installati `@google/genai` ^1.50 e `zod` ^3.25 in `apps/api`. Il `GeminiBillExtractor` è progettato dietro interfaccia `GeminiClient` per rendere lo SDK iniettabile (mock nei test). Pricing Gemini 2.0 Flash centralizzato in `pricing.ts` (input $0.10/1M, output $0.40/1M, USD→EUR 0.92).

## Struttura cartelle
```
bolletta-ai/
├── apps/
│   ├── api/          # AdonisJS 6 (TypeScript)
│   └── web/          # Nuxt 4 (TypeScript, <script setup>)
├── packages/
│   └── shared/       # Tipi + Zod schema condivisi
├── samples/          # Bollette di test (A2A luce, Loomen luce/gas)
├── storage/
│   └── bills/        # File originali salvati (gitignored)
├── phases/           # Questo piano
├── docker-compose.yml
├── pnpm-workspace.yaml
├── .env.example
└── README.md
```

## Naming
- **File:** kebab-case (`bill-extractor.ts`, `upload-form.vue`)
- **Classi/Componenti:** PascalCase (`GeminiBillExtractor`, `UploadForm`)
- **Funzioni/variabili:** camelCase (`parseItalianDate`)
- **DB:** snake_case (`pod_pdr`, `raw_extraction`, `extraction_cost_eur`)
- **Migrations:** `YYYY_MM_DD_HHMMSS_create_bills_table.ts`

## Schema DB — tabella `bills`
| Colonna               | Tipo PG                     | Null | Note                        |
|-----------------------|-----------------------------|------|-----------------------------|
| id                    | uuid PK                     | no   | default gen_random_uuid()   |
| type                  | text (CHECK IN enum)        | no   | `electricity` \| `gas`      |
| supplier              | text                        | no   |                             |
| customer_name         | text                        | sì   |                             |
| pod_pdr               | text                        | sì   |                             |
| period_start          | date                        | sì   |                             |
| period_end            | date                        | sì   |                             |
| consumption           | numeric(14,3)               | sì   |                             |
| consumption_unit      | text                        | sì   | `kWh` \| `Smc`              |
| total_amount          | numeric(12,2)               | sì   | EUR                         |
| due_date              | date                        | sì   |                             |
| invoice_number        | text                        | sì   |                             |
| raw_extraction        | jsonb                       | no   | risposta completa modello   |
| source_file_path      | text                        | no   | path relativo a storage/    |
| source_mime_type      | text                        | no   |                             |
| extraction_model      | text                        | no   | es. `gemini-2.5-flash`      |
| extraction_cost_eur   | numeric(10,6)               | no   |                             |
| created_at            | timestamptz                 | no   |                             |
| updated_at            | timestamptz                 | no   |                             |

## Interfacce condivise (packages/shared)

```ts
// Tipo bolletta
export type BillType = 'electricity' | 'gas'
export type ConsumptionUnit = 'kWh' | 'Smc'

// Risultato estrazione (campi-vetrina + dettaglio)
export interface BillExtractionResult {
  type: BillType
  supplier: string
  customerName: string | null
  podPdr: string | null
  periodStart: string | null      // ISO 8601 YYYY-MM-DD
  periodEnd: string | null
  consumption: number | null
  consumptionUnit: ConsumptionUnit | null
  totalAmount: number | null
  dueDate: string | null
  invoiceNumber: string | null
  rawDetail: Record<string, unknown>   // voci di costo, imposte, componenti
}

// Contratto estrattore (adapter pattern)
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
```

Lo **Zod schema** `billExtractionSchema` corrisponde 1:1 a `BillExtractionResult` ed è usato sia come structured output Gemini sia per validare la form frontend.

## API conventions

- **Base:** `/api/v1`
- **Content-type:** `application/json` (eccetto POST /bills = `multipart/form-data`)
- **Errori:** `{ error: { code: string, message: string, details?: unknown } }` con HTTP status semantici (400 validazione, 422 extraction failed, 500 server)
- **Lista:** `{ data: T[], meta: { total, page, perPage } }`
- **Dettaglio:** `{ data: T }`

### Endpoint
| Metodo | Path                    | Descrizione                       |
|--------|-------------------------|-----------------------------------|
| POST   | /api/v1/bills           | Upload + estrazione (multipart)   |
| GET    | /api/v1/bills           | Lista, filtri `?type=&supplier=`  |
| GET    | /api/v1/bills/:id       | Dettaglio                         |
| PATCH  | /api/v1/bills/:id       | Update campi-vetrina              |
| GET    | /api/v1/bills/:id/raw   | Download `raw_extraction` come .json |

## Validazione upload
- **Mime whitelist:** `application/pdf`, `image/jpeg`, `image/png`, `image/webp`
- **Size max:** 10 MB
- **Storage:** `storage/bills/{uuid}.{ext}` (gitignored)

## Testing conventions

- **Backend (Japa):** file `.spec.ts` accanto al sorgente o in `tests/`. Pattern AAA. Naming test: `test('should [behavior] when [condition]', ...)`. Mock Gemini SDK via implementazione alternativa di `BillExtractor`.
- **Frontend (Vitest + @testing-library/vue):** file `.spec.ts` accanto al componente. Mock fetch/API via MSW o stub di `$fetch`.
- **E2E (opzionale):** 1 happy-path con bolletta reale da `samples/`, SDK reale ma con flag ambiente.

## Dipendenze chiave (versioni effettive)
- `nuxt` ^4.4
- `@tailwindcss/vite` + `tailwindcss` ^4.2
- `@adonisjs/core` ^6.18, `@adonisjs/lucid` (da Fase 02, ^21+)
- `pg` (driver postgres — da Fase 02)
- `@google/genai` ^1.50 (installato in Fase 04, in `apps/api`)
- `zod` ^3.23 (in `packages/shared` da Fase 03; ^3.25 in `apps/api` da Fase 04 per usare ZodIssue negli errori)
- `@japa/runner` ^4 + `@japa/api-client` ^3 (backend), `vitest` ^4 + `@vue/test-utils` ^2 + `happy-dom` (frontend)

## Variabili ambiente (`.env.example`)
```
# api
PORT=3333
APP_KEY=
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_USER=bolletta
DB_PASSWORD=bolletta
DB_DATABASE=bolletta_ai
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
# web
NUXT_PUBLIC_API_BASE=http://localhost:3333/api/v1
```

## Convenzioni codice
- TypeScript strict ovunque
- ESLint + Prettier (config base Adonis/Nuxt)
- Commenti solo dove il "perché" non è ovvio (CLAUDE policy)
- Nessuna auth, nessun multi-utente (MVP)
