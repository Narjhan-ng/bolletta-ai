# Bolletta AI

Estrattore di bollette italiane (luce/gas) via vision LLM. Carichi un PDF o una foto, il backend lo passa a Gemini 2.5 Flash con structured output, salva in Postgres e mostra in UI i **campi principali in form editabile** + il **dettaglio completo in JSON**.

Monorepo pnpm: `apps/api` (AdonisJS 6) + `apps/web` (Nuxt 4 + Tailwind 4) + `packages/shared` (tipi + Zod schema).

---

## Quick start

**Prerequisiti**

- Node.js ≥ 20.6
- pnpm ≥ 10
- PostgreSQL 16+ (Docker **oppure** nativo)
- Chiave API Gemini — free tier da [aistudio.google.com](https://aistudio.google.com/apikey)

**Setup**

```bash
cp apps/api/.env.example apps/api/.env   # imposta GEMINI_API_KEY qui
pnpm install
docker compose up -d postgres            # oppure Postgres nativo (vedi sotto)
pnpm --filter api exec node ace migration:run
pnpm dev
```

- API: http://localhost:3333
- Web: http://localhost:3000

> **Dove va la chiave:** AdonisJS legge le env da `apps/api/.env` (risolto in `apps/api/start/env.ts`), non dal `.env` del root. Imposta `GEMINI_API_KEY` in `apps/api/.env`, altrimenti l'upload fallisce con `GEMINI_API_KEY is not set`.

Variabili in [`apps/api/.env.example`](./apps/api/.env.example). Cheat sheet comandi completo in [`RUN.md`](./RUN.md).

> **Postgres nativo** (senza Docker): crea role `bolletta` password `bolletta` e database `bolletta_ai` + `bolletta_ai_test`. Il resto del flow è identico.

---

## Cosa fa

1. **Carica** una bolletta luce o gas (PDF, JPG, PNG, WEBP — max 10 MB).
2. **Estrae** con Gemini 2.5 Flash: fornitore, intestatario, POD/PDR, periodo, consumo, importo, scadenza, numero fattura + dettaglio completo (voci di costo, imposte, componenti).
3. **Mostra** i campi-vetrina in form editabile e il payload JSON completo in un viewer collassabile.
4. **Lista + dettaglio**: tutte le bollette caricate, filtrabili per tipo e fornitore.

Foto da smartphone supportate nativamente — è un requisito esplicito e il motivo principale per cui il progetto è AI-first e non OCR+template.

> Le bollette di esempio vanno in [`samples/`](./samples). La directory è tracciata vuota nel repo: aggiungi tu i file (A2A, Loomen, ecc.) per un test manuale end-to-end.

---

## Approccio: perché AI-first

L'alternativa classica è **OCR + template per fornitore**: estrai testo con Tesseract/AWS Textract, poi per ogni fornitore scrivi regex o parser posizionali che pescano i campi. Funziona bene finché l'universo dei fornitori è piccolo e stabile. In pratica:

| Aspetto                          | OCR + template                          | Singolo prompt multimodale               |
| -------------------------------- | --------------------------------------- | ---------------------------------------- |
| Costo sviluppo iniziale          | Alto (un template per fornitore)        | Basso (uno schema Zod, un prompt)        |
| Costo marginale nuovo fornitore  | Giorni di lavoro                        | Zero (funziona out-of-the-box)           |
| Foto storte / sbiadite           | Fragile (OCR fatica)                    | Robusto (il modello ragiona sul contesto) |
| PDF con layout strano            | Spesso rotto                            | Gestito                                  |
| Manutenzione                     | Template si rompono a ogni restyling    | Nessuna                                  |
| Costo runtime per bolletta       | Molto basso (~€0)                       | Basso (~€0.001–0.003)                    |

**Scelta:** un **singolo prompt multimodale con structured output**. Lo schema Zod è il contratto; il modello compila i campi direttamente. Zero parsing custom, supporto implicito a fornitori mai visti, supporto nativo a foto scattate male — proprio il requisito più difficile.

**Rischi mitigati**

- **Hallucination / schema mismatch** → validazione Zod post-risposta. Se il modello risponde male, l'API torna `422` senza salvare record parziali.
- **File non-bolletta** → il prompt prevede un esito `NOT_A_BILL` esplicito.
- **Audit / debugging** → l'intera risposta grezza va in colonna `raw_extraction` (jsonb), più log strutturato con token usage e costo stimato per ogni chiamata.

---

## Architettura

```
┌──────────────┐    multipart     ┌──────────────────┐
│  Nuxt 4 UI   │ ───────────────> │  AdonisJS 6 API  │
│  (apps/web)  │ <───── JSON ──── │  (apps/api)      │
└──────────────┘                  └────────┬─────────┘
                                           │
                                           │ BillExtractor (interface)
                                           ▼
                                  ┌──────────────────┐
                                  │ GeminiBillExtrac-│
                                  │ tor              │───> Gemini 2.5 Flash
                                  └──────────────────┘
                                           │
                                           ▼
                                  ┌──────────────────┐
                                  │  PostgreSQL      │
                                  │  table: bills    │
                                  └──────────────────┘
```

**Punti chiave**

- **Adapter pattern:** `BillExtractor` è un'interfaccia in [`packages/shared/src/types.ts`](./packages/shared/src/types.ts) (tipo pubblico condiviso) + [`apps/api/app/services/extractors/bill-extractor.ts`](./apps/api/app/services/extractors/bill-extractor.ts) (factory). `GeminiBillExtractor` è una sua implementazione. Swappare con Claude, GPT-4o, Groq o un Llama vision self-hosted è una factory nuova, zero modifiche a controller/UI/DB. Nei test di integrazione si inietta un `FakeBillExtractor` (in `tests/fixtures/extractors.ts`) che restituisce output deterministico.
- **Structured output come contratto:** lo schema Zod `billExtractionSchema` in [`packages/shared`](./packages/shared) è importato sia dal backend (per il prompt Gemini e la validazione della risposta) sia dal frontend (per tipizzare la form). Un'unica sorgente di verità.
- **PDF nativo a Gemini:** niente pipeline `pdf → immagini`. L'SDK `@google/genai` accetta PDF direttamente, il modello li processa multimodalmente.
- **Monorepo semplice:** solo pnpm workspaces. Niente Nx / Turbo — tre workspace non ne giustificano la complessità.
- **Persistenza:** campi-vetrina in colonne dedicate (query filtrabili), payload completo in `raw_extraction` jsonb (audit + feature future tipo ricerca cross-voce).

---

## Scelta del modello

Gemini 2.5 Flash è la scelta per questo MVP. Valutazione rapida:

| Modello               | Multimodale PDF+foto | Costo (input/output per 1M tok) | Free tier | Note                              |
| --------------------- | -------------------- | ------------------------------- | --------- | --------------------------------- |
| **Gemini 2.5 Flash**  | Sì, nativo           | $0.30 / $2.50                   | Generoso  | **Scelto** — costo/capacità migliori |
| Claude Sonnet 4       | Sì, nativo (PDF+immagini) | $3.00 / $15.00             | No        | Qualità alta ma ~10x più caro     |
| GPT-4o                | Sì                   | $2.50 / $10.00                  | No        | Simile a Claude su costo          |
| Llama 3.2 Vision self-hosted | Sì            | €0 marginale + infra            | N/A       | Zero data-leak ma GPU da gestire  |

> Nota: il progetto inizialmente puntava a Gemini 2.0 Flash ($0.10 / $0.40 per 1M token), deprecato per i nuovi account Google AI nel Q1 2026. Switch a 2.5 Flash indolore grazie all'adapter pattern — una costante nel codice, una variabile env, pricing aggiornato.

**Criteri:** (1) supporto nativo a PDF e foto senza pre-processing, (2) costo marginale che regga un modello di pricing (vedi sotto), (3) free tier per sviluppo e demo.

Grazie all'adapter pattern, la scelta è **reversibile**: se domani serve privacy estrema (clienti sanitari, PA) si ribalta su Llama self-hosted senza rifare il dominio.

---

## Budget e rivendibilità

**Costo marginale per bolletta: ~€0.002–0.008** con Gemini 2.5 Flash.

Stima: una bolletta tipica (2 pagine PDF) consuma ~2k token input + ~1k token output. A $0.30/$2.50 per 1M token e cambio USD→EUR ~0.92:

```
(2000 × 0.30 + 1000 × 2.50) / 1_000_000 × 0.92 ≈ €0.0029
```

Osservato su bolletta Loomen gas reale (PDF 2 pagine): 2653 input + ~190 output → **€0.0012**. Con margine per foto ad alta risoluzione, PDF più lunghi, o `rawDetail` molto dettagliato: **€0.002–0.008**. Il campo `extraction_cost_eur` in DB traccia il costo reale di ogni estrazione.

**Pricing proponibile al cliente finale**

| Tier     | Prezzo                  | Note                             |
| -------- | ----------------------- | -------------------------------- |
| Base     | €0.10 / bolletta        | fino a 1.000/mese                |
| Volume   | €0.05 / bolletta        | oltre 1.000/mese                 |
| Enterprise | custom                | SLA + deployment dedicato        |

Margine lordo **> 95%** sul costo AI grezzo.

**Leve di valore non-commodity** (alzano il prezzo percepito, non il costo)

- **Normalizzazione voci cross-fornitore** — confronto diretto tra A2A, Enel, Eni, Loomen, ecc.
- **Alert scadenze** — notifica automatica X giorni prima del `due_date`.
- **Comparazione tariffe** e suggerimento switch fornitore.
- **Export contabile** — Fatture in cloud, SAP, pacchetti TeamSystem.
- **Dashboard consumi** aggregata per cliente / sede.

**Privacy / GDPR**

Le bollette contengono dati personali (intestatario, POD/PDR = identificativi di utenza). In produzione servono due possibili strade:

1. **DPA con Google Cloud + Gemini API region UE** per clienti che accettano processing extra-stack.
2. **Modello open self-hosted** (Llama vision, Qwen2-VL) per clienti con requisiti stringenti — residenza dati, no-processing extra-UE, settori regolamentati. L'adapter pattern rende lo switch invisibile al resto dell'app.

---

## Stato attuale e roadmap

**Implementato (MVP funzionante end-to-end)**

- [x] Upload file con validazione mime + size 10 MB
- [x] Estrazione AI con Gemini 2.5 Flash + structured output Zod
- [x] Persistenza Postgres (campi-vetrina + `raw_extraction` jsonb)
- [x] Tracking costo per chiamata (`extraction_cost_eur`)
- [x] 5 endpoint REST `/api/v1/bills` (upload, lista + filtri, dettaglio, patch, raw download)
- [x] Form editabile campi-vetrina + viewer JSON collassabile (custom, no dep)
- [x] Lista paginata con filtri tipo/fornitore e debounce
- [x] UI polish: design tokens, skeleton, file preview, copy button, responsive
- [x] Test suite: **75/75** (shared 30, api 32, web 13 component + 30 composable)

**Fuori scope MVP**

- Autenticazione / multi-utente
- Pagamenti, billing
- Dashboard analytics
- Mobile app

**Prossimi passi naturali** (in ordine di valore)

1. Auth + multi-tenant (per qualsiasi uso reale).
2. Alert scadenze (cron + email/webhook).
3. Export contabile (Fatture in cloud come primo target).
4. Normalizzazione voci + confronto tariffe.
5. E2E con browser automation (Playwright) — oggi i test visuali sono manuali.

---

## Testing

```bash
pnpm test                    # tutti i workspace
pnpm --filter api test       # Japa (backend)
pnpm --filter web test       # Vitest (frontend)
pnpm --filter shared test    # Vitest (schemas)
```

**Copertura**

- **`packages/shared`** — Zod schema + normalizzazione date/numeri italiani (30 test).
- **`apps/api`** — integration sui 5 endpoint con `FakeBillExtractor` iniettato; rollback del file su errore di estrazione; DB di test separato (32 test).
- **`apps/web`** — logic in composable puri (`useUploadFlow`, `useBillForm`, `useBillsList`, `useClipboard`, `useFilePreview`) per testabilità senza runtime Nuxt; component test su `BillsTable`, `JsonViewer`, `FilePreview`, `Skeleton`, `CopyButton`.

**Convenzioni** — pattern AAA, naming `test('should [behavior] when [condition]')`, nessun mock del DB (integration test usano DB reale di test).

---

## Struttura repo

```
bolletta-ai/
├── apps/
│   ├── api/                    # AdonisJS 6 + Lucid
│   │   ├── app/
│   │   │   ├── controllers/    # bills_controller.ts
│   │   │   ├── models/         # bill.ts
│   │   │   ├── services/
│   │   │   │   ├── bill_service.ts
│   │   │   │   ├── bill_extractor_provider.ts   # DI per BillExtractor
│   │   │   │   └── extractors/                  # bill-extractor, gemini-bill-extractor, pricing, errors
│   │   │   └── validators/
│   │   ├── config/
│   │   ├── database/migrations/
│   │   ├── start/routes.ts
│   │   └── tests/              # functional + unit + fixtures/extractors.ts (FakeBillExtractor)
│   └── web/                    # Nuxt 4 + Tailwind 4
│       ├── app/
│       │   ├── components/     # UploadForm, BillsTable, JsonViewer, FilePreview, …
│       │   ├── composables/    # useUploadFlow, useBillForm, useBillsList, …
│       │   ├── pages/          # index, bills/index, bills/[id]
│       │   └── assets/css/     # design tokens (Tailwind @theme)
│       └── tests/
├── packages/
│   └── shared/                 # Zod schema + tipi BillExtractor, normalizzatori
├── samples/                    # bollette di test (aggiungere manualmente)
├── storage/bills/              # file caricati (gitignored)
├── phases/                     # piano di fasi: CONTRACTS + STATE + fasi
├── docker-compose.yml          # solo servizio postgres
├── .env.example
├── README.md
├── RUN.md                      # cheat sheet comandi
└── PROJECT.md                  # spec iniziale del test
```

---

## Note sul processo

Progetto sviluppato con **Claude Code** usando un workflow **phase-plan** custom: `PROJECT.md` è stato decomposto in 9 fasi atomiche (`phases/`), ciascuna con contratti cross-fase in `CONTRACTS.md` e stato in `STATE.md`. Ogni fase è stata eseguita con ciclo **TDD Red → Green → Refactor**, con test scritti prima del codice per guidare il design delle interfacce.

È coerente con il modo in cui integro l'AI nei miei flussi quotidiani da ~3 anni: l'AI non sostituisce il design, lo accelera — il lavoro intellettuale resta il phase plan + i contratti, Claude Code implementa sotto vincolo.
