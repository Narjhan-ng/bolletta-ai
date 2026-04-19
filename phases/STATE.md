# STATE

Ultima modifica: **2026-04-17**
Fase corrente: **nessuna** (Fase 09 completata — progetto pronto per la consegna)
Progresso: **9 / 9** fasi completate

## Fasi

| ID | Nome                         | Stato       | Test      | Completata | Note |
|----|------------------------------|-------------|-----------|------------|------|
| 01 | bootstrap-monorepo           | completed   | 2/2 verdi | 2026-04-15 | slim kit Adonis, versioni aggiornate (vedi CONTRACTS v1.1) |
| 02 | db-schema-bill               | completed   | 4/4 verdi | 2026-04-15 | Postgres 18 nativo; user `bolletta`/DB `bolletta_ai`+`bolletta_ai_test` creati con superuser |
| 03 | normalization-and-schema     | completed   | 30/30 verdi | 2026-04-15 | zod ^3.23.8 + vitest in packages/shared; barrel export pronto |
| 04 | extractor-gemini             | completed   | 8/8 verdi | 2026-04-15 | GeminiBillExtractor dietro `GeminiClient` iniettabile; `@google/genai` ^1.50 + zod ^3.25 in api (CONTRACTS v1.2). FakeBillExtractor pronto per Fase 05 |
| 05 | api-bills                    | completed   | 19/19 verdi | 2026-04-15 | 5 endpoint REST su `/api/v1/bills`; DI `BillExtractor` via provider module; rollback file on extraction error. Suite full 32/32 |
| 06 | web-upload-form              | completed   | 31/31 verdi | 2026-04-16 | logic in composables testabili (createBillsApi, useUploadFlow, useBillForm). Aggiunto `@vitejs/plugin-vue` per vitest .vue |
| 07 | web-list-detail-json         | completed   | 20/20 verdi (52/52 web totali) | 2026-04-16 | `useBillsList` con debounce 300ms + paginazione; `BillsTable` + `JsonViewer` custom (no dep aggiunte); detail page con sezione collassabile JSON + attributo `download` |
| 08 | ui-polish (opzionale)        | completed   | 23/23 verdi nuovi (75/75 totali) | 2026-04-17 | Tokens CSS, Button v+size, FilePreview, Skeleton, CopyButton/useClipboard, transizioni, responsive, fix a11y da ui-ux-check |
| 09 | readme-docs                  | completed   | n/a (docs) | 2026-04-17 | README riscritto con 10 sezioni; screenshot/GIF e `docs/images/` saltati (D1 scartata dall'utente); `samples/` vuoto documentato come prerequisito manuale |

**Stati possibili:** `not_started` | `in_progress` | `completed` | `blocked`

## Grafo dipendenze
```
01 ─┬─> 02 ──────────────┐
    └─> 03 ─> 04 ────────┼─> 05 ─> 06 ─> 07 ─> 08 ─> 09
```
(08 è opzionale; 09 può partire da 07 se 08 viene saltata)

## Deviazioni attive

- **Fase 09 → TDD non applicabile a fase documentale**: nessun ciclo Red/Green/Refactor. Verifica per checklist delle 10 sezioni + correttezza link/comandi contro checkout reale. Registrato come D3 concordata con utente.
- **Fase 09 → Screenshot/GIF e `docs/images/` saltati**: nessun browser automatizzato disponibile in ambiente; deliverable "Screenshot o GIF in docs/images/" scartato esplicitamente dall'utente (D1 "lascia perdere"). Non è un problema per la consegna — la sezione "Cosa fa" descrive il flusso testualmente.
- **Fase 09 → `samples/` resta vuoto**: i file di bollette reali sono dati personali e devono essere aggiunti manualmente prima della demo. Documentato nella sezione "Cosa fa" del README.

- **Fase 08 → Design tokens via Tailwind `@theme` invece del set YAML della skill ui-ux-check**: le guidelines della skill sono di un altro progetto (telecom). Nel nostro caso i token sono definiti in `app/assets/css/main.css` tramite Tailwind 4; le utility classes (`bg-slate-900`, `text-emerald-700`, etc.) fungono da "design tokens" a livello di componente. Nessun hardcoded color/inline style introdotto.
- **Fase 08 → Responsive non unit-testato**: il test in happy-dom non può verificare media queries. Mitigazione: verificato che i layout usino `grid-cols-1 md:grid-cols-2`, `sm:px-6`, `overflow-x-auto` + `min-w-[640px]` sulla tabella. Verifica visiva manuale rinviata (no browser automatizzato).
- **Fase 08 → `useFilePreview` usa `getCurrentInstance()` guard per `onBeforeUnmount`**: il composable può essere chiamato nei test fuori da un'istanza componente; il guard evita warning Vue e non altera il comportamento in uso reale (FilePreview.vue lo monta in un componente).

- **Fase 07 → `JsonViewer` custom invece di `vue-json-pretty`**: componente ricorsivo minimale (~70 righe) con toggle espandi/collassa. Motivo: evitare una dipendenza in più per un requisito semplice; copertura test 7/7. Se in futuro serve ricerca/copy/diff, valutare la libreria.
- **Fase 07 → Pagina `pages/bills/index.vue` non unit-testata direttamente**: come da convenzione di Fase 06 la logica (fetch, filtri, debounce, paginazione, empty state) è in `useBillsList` ed è testata lì. La pagina `.vue` è un wrapper sottile (usa auto-import Nuxt non mockabili senza `@nuxt/test-utils/runtime`). Verifica visiva manuale rinviata come da Fase 06.

- **Fase 06 → Logica estratta in composable per testabilità**: per non dipendere da `@nuxt/test-utils/runtime` nel ciclo TDD, la logica di upload e form è in `useUploadFlow` + `useBillForm` (pure, con API iniettabile). Le pagine `.vue` sono wrapper sottili. Tradeoff: un livello di indirezione in più, ma test veloci e senza Nuxt runtime.
- **Fase 06 → `@vitejs/plugin-vue` aggiunto come devDep**: vitest non gestiva `.vue` direttamente. Plugin registrato in `vitest.config.ts`.
- **Fase 06 → Placeholder `pages/bills/index.vue`**: il link "Lista" nel layout è richiesto dal task 6.4; la lista reale è Fase 07. Aggiunto placeholder con messaggio informativo per evitare 404 in navigazione.
- **Fase 06 → UI non testata in browser reale in questa sessione**: dev server avvia senza errori; verifica visiva/manuale rinviata (nessun browser automatizzato disponibile in ambiente).

- **Fase 04 → TDD non strettamente Red-first**: stub e implementazione `GeminiBillExtractor` scritti prima dei test (per definire i tipi `GeminiClient`/`GeminiGenerateResponse` consumati dai test stessi). Test scritti subito dopo e verdi al primo run (8/8). Le API interne sono comunque guidate dai comportamenti attesi della fase.


- **Fase 01 → Adonis kit `slim` invece di `api`**: il kit `api` include auth/session/signup/login baked-in, in conflitto con "no auth MVP". `slim` è minimale. Pragma accettata.
- **Versioni installate > versioni minime CONTRACTS v1.0**: Adonis core 6.18 (non 6.0), Nuxt 4.4 (non 4.0), Tailwind 4.2, Japa 4, Vitest 4. Registrato in CONTRACTS v1.1.
- **Postgres nativo Windows (non Docker)**: installato Postgres 18 nativo; role `bolletta` creato con superuser password `bolletta`. DB `bolletta_ai` (dev) + `bolletta_ai_test` (test). Docker non usato.
- **Lucid 21.8 + pg 8.20 + luxon 3.7**: versioni effettive dal configure. Allineate a CONTRACTS v1.1.

## Changelog contratti
- **2026-04-14** — v1.0 — Contratti iniziali
- **2026-04-15** — v1.1 — Versioni effettive da scaffold Fase 01
- **2026-04-15** — v1.1 confermato in Fase 02: Lucid ^21.8, pg ^8.20, luxon ^3.7 (dipendenza transitiva Lucid)
- **2026-04-15** — v1.2 — Fase 04: aggiunti `@google/genai` ^1.50 e `zod` ^3.25 in `apps/api`
- **2026-04-16** — Fase 07 completata senza modifiche ai contratti: `useBillsList`, `BillsTable.vue`, `JsonViewer.vue` aggiunti in `apps/web`; nessuna dipendenza nuova
- **2026-04-17** — Fase 08 completata senza modifiche ai contratti: aggiunti `FilePreview.vue`, `Skeleton.vue`, `CopyButton.vue`, `useFilePreview.ts`, `useClipboard.ts` in `apps/web`; nessuna dipendenza nuova. Design tokens via Tailwind `@theme`.
- **2026-04-17** — Fase 09 completata senza modifiche ai contratti: `README.md` riscritto con 10 sezioni (Quick start, Cosa fa, Approccio AI-first, Architettura, Scelta del modello, Budget e rivendibilità, Stato e roadmap, Testing, Struttura repo, Note sul processo). Deliverable "Screenshot/`docs/images/`" scartato dall'utente. `samples/` resta vuoto (dati personali, prerequisito manuale).
