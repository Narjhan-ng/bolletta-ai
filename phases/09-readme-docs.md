# Fase 09 — README + documentazione tecnica

## Metadata
- **ID:** 09
- **Priorità:** critical (è il deliverable di consegna del test)
- **Dipende da:** 07 (08 opzionale)
- **Produce per:** —
- **Sezioni CONTRACTS rilevanti:** tutte, come sintesi finale

## Stato del mondo all'ingresso
- App completa e funzionante (core + eventuale polish).
- Memory `Interview context — bolletta-ai` è il north star del tono del documento.

## Obiettivo

Il README è il **documento di consegna** del test tecnico. Destinatari: team che non è addentro all'AI. Deve raccontare:
1. Come avviare il progetto.
2. **Perché** le scelte tecniche sono quelle (approccio AI-first vs OCR+template).
3. **Quanto costa** e **quanto si può rivendere**.
4. Cosa c'è ora e cosa sarebbe il passo successivo naturale.

## Task

### 9.1 — Sezione `## Quick start`
**Contenuto atteso:**
- Prerequisiti (pnpm, Docker, chiave Gemini API).
- 3 comandi copy-paste: `docker compose up -d postgres`, `pnpm install`, `pnpm dev`.
- Link a `.env.example`.

### 9.2 — Sezione `## Cosa fa`
**Contenuto atteso:**
- Descrizione breve (3-4 righe): carica una bolletta luce/gas (PDF o foto), estrae campi principali in form editabile + dettaglio completo in JSON.
- GIF o 2-3 screenshot dell'app reale.

### 9.3 — Sezione `## Approccio: perché AI-first`
**Contenuto atteso:**
- Contrasto con approccio classico OCR + template-per-fornitore: costi di sviluppo, rigidità, costo marginale per nuovo fornitore.
- Approccio scelto: **un singolo prompt multimodale + structured output**. Vantaggi: zero parsing custom, supporta fornitori mai visti, supporta foto (dove l'OCR fatica), evoluzione guidata dai dati.
- Rischi mitigati: validazione Zod post-risposta, fallback `NOT_A_BILL`/`EXTRACTION_FAILED`, log strutturato per audit.

### 9.4 — Sezione `## Architettura`
**Contenuto atteso:**
- Diagramma testuale o immagine: Nuxt → Adonis → `BillExtractor` (interfaccia) → `GeminiBillExtractor` → Gemini API; Postgres per persistenza.
- **Adapter pattern:** `BillExtractor` è pluggabile → si può swappare con Claude, Groq, o un modello self-hosted senza toccare controller o UI.
- Structured output come contratto (Zod schema condiviso tra backend e frontend).
- Scelta PDF nativo a Gemini (no conversione a immagini).
- Monorepo pnpm semplice (no Nx/Turbo).

### 9.5 — Sezione `## Scelta del modello`
**Contenuto atteso:**
- Perché Gemini 2.0 Flash: multimodale nativo (PDF + foto), free tier generoso, context window ampio, costo bassissimo per token.
- Alternative valutate: Claude 3.5 Sonnet (qualità alta, costo 5-10x), GPT-4o (simile a Claude), Llama vision self-hosted (costo 0 ma infra da gestire).
- Tabella breve comparativa.

### 9.6 — Sezione `## Budget e rivendibilità`
**Contenuto atteso:**
- Costo marginale stimato per bolletta: **~€0.001–0.003** con Gemini 2.0 Flash.
- Free tier → demo e piccoli pilot senza costi.
- Pricing proponibile ai clienti finali:
  - Tier base: **€0.10/bolletta fino a 1k/mese**
  - Tier volume: **€0.05/bolletta oltre 1k/mese**
  - Margine lordo > 95%.
- Leve di valore non-commodity (queste alzano il prezzo percepito, non il costo):
  - Normalizzazione voci cross-fornitore
  - Alert scadenze
  - Comparazione tariffe / suggerimento switch
  - Export contabile (Fatture in cloud, SAP, ecc.)
- **Privacy/GDPR:** le bollette contengono dati personali. In produzione serve DPA con Google Cloud **oppure** deployment di un modello open (Llama vision) per clienti con requisiti stringenti di residenza dati o non-processing extra-UE.

### 9.7 — Sezione `## Stato attuale e roadmap`
**Contenuto atteso:**
- Checklist di ciò che è implementato (funzionalità core + eventuale polish).
- Fuori scope noti (auth, multi-utente, pagamenti, dashboard analytics).
- Prossimi passi naturali: auth, multi-tenant, export contabile, alert scadenze, confronto tariffe.

### 9.8 — Sezione `## Testing`
**Contenuto atteso:**
- Come eseguire i test: `pnpm test`, `pnpm --filter api test`, `pnpm --filter web test`.
- Copertura: unit su normalizzazione, integration su API con extractor fake, component test su componenti chiave.

### 9.9 — Sezione `## Struttura repo`
**Contenuto atteso:**
- Tree annotato delle cartelle principali.

### 9.10 — Sezione `## Note sul processo`
**Contenuto atteso (breve, onesto):**
- Progetto sviluppato usando Claude Code con workflow phase-plan (decomposizione in fasi atomiche, TDD integrato) — coerente con il modo in cui integro l'AI nei miei flussi di lavoro quotidiani.

## Deliverable
- [ ] `README.md` nella root del repo con tutte le sezioni sopra
- [ ] Screenshot o GIF in `docs/images/`
- [ ] Verifica che tutti i link interni e i comandi funzionino su una checkout pulita

## Stato del mondo all'uscita
- Progetto pronto per la consegna: codice + documentazione self-contained.
- Il committente, anche senza background AI, capisce cosa è stato costruito, perché, quanto costa, e quanto potrebbe valere.
