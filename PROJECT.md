# Project: Bolletta AI — Estrattore di bollette gas/luce

## Overview

Mini-applicazione che accetta bollette italiane di energia elettrica e gas (PDF o foto), estrae i dati tramite un vision LLM e li restituisce in due forme: (1) un set di **campi principali normalizzati** visualizzati in una form editabile, (2) il **dettaglio completo** delle voci estratte come JSON. Obiettivo del progetto: realizzare un test tecnico che dimostri un approccio AI-first all'estrazione documentale, sostituendo pipeline OCR+template con un singolo prompt multimodale. L'interfaccia parte volutamente minimale nelle fasi core — il valore primario è nell'estrazione e nell'architettura — ma una **fase finale opzionale di UI polish** è prevista se il tempo lo consente, per consegnare un risultato anche visivamente curato.

## Tech Stack

| Layer        | Tecnologia              | Versione | Note                                                                 |
| ------------ | ----------------------- | -------- | -------------------------------------------------------------------- |
| Frontend     | Nuxt                    | 4.x      | Vue 3, Composition API, `<script setup>`                             |
| Styling      | Tailwind CSS            | 4.x      | Via `@nuxtjs/tailwindcss` o equivalente supportato                   |
| Backend      | AdonisJS                | 6.x      | TypeScript, route-based controllers                                  |
| Database     | PostgreSQL              | 16+      | Locale via Docker per dev                                            |
| ORM          | Lucid ORM               | 21+      | Incluso in AdonisJS                                                  |
| AI / LLM     | Gemini 2.0 Flash        | latest   | SDK `@google/genai`, free tier per demo; PDF e immagini nativi       |
| Validazione  | Zod                     | 3.x      | Schema condivisi per structured output e form                        |
| Testing      | Japa (backend) + Vitest (frontend) | — | Runner nativo AdonisJS; Vitest per componenti Nuxt           |
| Infra        | Docker Compose          | —        | Solo servizio `postgres` per dev locale                              |

## Entità Principali

### Bill

Rappresenta una bolletta caricata e processata.

| Campo              | Tipo          | Descrizione                                                |
| ------------------ | ------------- | ---------------------------------------------------------- |
| id                 | UUID          | Identificativo unico                                       |
| type               | enum          | `electricity` \| `gas`                                     |
| supplier           | string        | Fornitore (es. "A2A", "Loomen")                            |
| customer_name      | string \| null| Intestatario                                               |
| pod_pdr            | string \| null| Codice POD (luce) o PDR (gas)                              |
| period_start       | date \| null  | Inizio periodo di fatturazione                             |
| period_end         | date \| null  | Fine periodo                                               |
| consumption        | numeric \| null | Consumo totale (kWh o Smc)                               |
| consumption_unit   | string \| null| `kWh` \| `Smc`                                             |
| total_amount       | numeric \| null | Importo totale in EUR                                    |
| due_date           | date \| null  | Scadenza                                                   |
| invoice_number     | string \| null| Numero fattura                                             |
| raw_extraction     | jsonb         | JSON completo restituito dal modello (dettaglio esteso)   |
| source_file_path   | string        | Path del file originale salvato                            |
| source_mime_type   | string        | `application/pdf`, `image/jpeg`, `image/png`, `image/webp` |
| extraction_model   | string        | Nome/versione del modello usato (audit)                   |
| extraction_cost_eur| numeric       | Costo stimato della chiamata (per tracking rivendita)     |
| created_at         | timestamp     |                                                            |
| updated_at         | timestamp     |                                                            |

**Relazioni:** nessuna per il MVP (no multi-utente).

## Funzionalità

### Area: Upload e processing

- [ ] **Upload file** — L'utente carica un file (PDF o immagine). Validazione lato server: mime type in whitelist, dimensione max 10 MB. Il file viene salvato su disco (`storage/bills/{uuid}.{ext}`).
- [ ] **Estrazione AI** — Il backend invia il file a Gemini 2.0 Flash con uno **structured output schema** che definisce sia i campi-vetrina sia la struttura del dettaglio (voci di costo, componenti tariffarie, imposte). La risposta è validata con Zod.
- [ ] **Persistenza** — I campi-vetrina normalizzati sono salvati in colonne dedicate; l'intera risposta del modello va in `raw_extraction` (jsonb) per query future e audit.
- [ ] **Gestione errori** — Se il modello risponde male (schema invalido, file non leggibile, file non riconosciuto come bolletta), l'API risponde con messaggio chiaro e non salva record parziali.

### Area: Visualizzazione e modifica

- [ ] **Form campi principali** — Dopo l'estrazione, l'utente vede i campi-vetrina in una form editabile (fornitore, tipo, POD/PDR, periodo, consumo, totale, scadenza). Può correggere valori e salvare.
- [ ] **Viewer JSON dettaglio** — Sezione collassabile che mostra `raw_extraction` con syntax highlighting (albero espandibile).
- [ ] **Lista bollette** — Pagina con l'elenco delle bollette caricate, filtrabile per tipo (luce/gas) e fornitore. Click → dettaglio.
- [ ] **Download JSON** — Bottone per scaricare `raw_extraction` come file `.json`.

### Area: Osservabilità e costi

- [ ] **Tracking costi** — Ogni estrazione registra `extraction_cost_eur` (stima calcolata da token usage × prezzo modello). Utile per il discorso rivendita nel README.
- [ ] **Log estrazioni** — Log strutturato su ogni chiamata al modello: file, durata, token input/output, esito.

### Area: UI Polish (fase finale opzionale)

> Da affrontare **solo dopo** che tutte le funzionalità core sono complete e stabili. Se il tempo stringe, questa area si taglia in blocco senza impatti sulla consegna.

- [ ] **Design system minimale** — Palette coerente, tipografia, spaziature consistenti (Tailwind config custom).
- [ ] **Drop-zone curata** — Drag & drop con feedback visuale, preview del file caricato, stati hover/active.
- [ ] **Stati di caricamento** — Skeleton/progress durante l'estrazione (operazione che dura secondi, l'utente va rassicurato).
- [ ] **Empty/error state** — Illustrazioni o icone quando la lista è vuota o l'estrazione fallisce, con call-to-action chiara.
- [ ] **Micro-interazioni** — Transizioni sobrie su apertura dettaglio, copia JSON, salvataggio form.
- [ ] **Responsive** — L'app deve essere almeno usabile da tablet; mobile non è prioritario ma non va rotto.

## Requisiti Non Funzionali

- **Performance:** estrazione end-to-end < 10s per bolletta tipica (2 pagine). Non è un requisito hard — accettabile anche 15s.
- **Sicurezza:** la chiave API Gemini vive solo lato backend, mai esposta al frontend. File upload validato (mime + dimensione). Non si implementa auth nel MVP — l'app è pensata come demo locale.
- **Accessibilità:** label form associate, contrasto AA, navigazione da tastiera. Non è il focus ma non va attivamente rotto.
- **Testing:** unit test su normalizzazione dati e validazione schema; integration test sull'endpoint di estrazione con risposta LLM mockata; almeno 1 test e2e "happy path" con bolletta reale (se possibile).
- **Portabilità:** il progetto deve avviarsi con `docker compose up -d postgres` + `pnpm install` + `pnpm dev` in entrambi i workspace.

## Vincoli e Decisioni Architetturali

- **Monorepo semplice** con due cartelle sorelle: `apps/web` (Nuxt 4) e `apps/api` (AdonisJS 6). Niente tooling monorepo pesante (no Nx, no Turbo) — solo pnpm workspaces.
- **Estrattore AI astratto dietro interfaccia** `BillExtractor` con implementazione `GeminiBillExtractor`. Consente swap futuro (Claude, Groq) senza toccare i controller. Nel README si documenta l'adapter pattern.
- **Structured output, non prompt free-form**: lo schema JSON è la specifica; il prompt serve solo a disambiguare edge case italiani (POD vs PDR, periodo, formato date `gg/mm/aaaa` → ISO).
- **PDF nativo a Gemini**: nessuna pipeline `pdf → immagini`. Se il file è PDF, viene passato così com'è all'SDK.
- **Normalizzazione date e numeri**: il modello restituisce stringhe nel formato italiano; un layer di normalizzazione (pure function testata) converte in ISO 8601 e `number`.
- **Migration-first**: ogni cambio schema DB passa da una migration Lucid, mai modifiche manuali.
- **No autenticazione** nel MVP. Menzionata nel README come prossimo passo naturale.

## Note Aggiuntive

### Contesto del test tecnico
Test asincrono per una posizione di sviluppatore. L'azienda ha già una versione interna di questo progetto (probabilmente OCR + template per fornitore). Valutano: (1) approccio AI-first, (2) scelta tool e ragionamento su costi/rivendibilità, (3) qualità del codice scritto insieme a Claude Code. L'interfaccia nelle fasi core deve restare **funzionale e pulita** (no fronzoli); una **fase finale opzionale** è riservata al polish UI/UX (animazioni sobrie, stati di caricamento curati, empty/error state, micro-interazioni) per alzare la percezione di qualità del consegnato.

### Bollette di esempio disponibili
- Luce A2A (1)
- Luce Loomen (1)
- Gas Loomen (1)

Da collocare in `samples/` nella root del progetto. Usate per test manuali e, dove possibile, per un test e2e.

### Budget e rivendibilità (da riportare nel README)
- Costo marginale stimato per bolletta: **~€0.001–0.003** con Gemini 2.0 Flash (free tier copre la demo; a regime, ~€1–3 per 1000 bollette).
- Modello di pricing proponibile: tier per volume (es. €0.10/bolletta fino a 1k/mese, €0.05 oltre) → margine lordo >95%.
- Leve di valore non-commodity: normalizzazione voci cross-fornitore, alert scadenze, comparazione tariffe, export contabile. Queste features NON sono nel MVP ma vanno menzionate come roadmap.
- Privacy/GDPR: le bollette contengono dati personali. Nota nel README che in produzione serve DPA con Google o self-hosting di un modello open (Llama vision) per clienti che non accettano data processing su cloud USA.

### Fuori scope (per evitare scope creep)
- Autenticazione multi-utente
- Pagamenti / billing
- Dashboard analytics
- Confronto automatico tra bollette
- Export su contabilità esterna
- Mobile app
