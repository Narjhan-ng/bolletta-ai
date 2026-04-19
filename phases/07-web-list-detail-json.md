# Fase 07 — Frontend: lista + JSON viewer + download

## Metadata
- **ID:** 07
- **Priorità:** high
- **Dipende da:** 05, 06
- **Produce per:** 08, 09
- **Sezioni CONTRACTS rilevanti:** API conventions, Interfacce condivise

## Stato del mondo all'ingresso
- Upload + form funzionanti.
- API lista/dettaglio/raw disponibili.

## Task

### 7.1 — Pagina `/bills` — lista
**Comportamenti attesi:**
- Al mount, chiama `listBills()` e mostra tabella con colonne: fornitore, tipo (badge luce/gas), periodo, importo, scadenza, data caricamento, azioni (apri).
- Filtri in alto: select `type` (tutti/luce/gas), input `supplier` (debounced 300ms).
- Dato un filtro applicato, rilancia la fetch con query string.
- Paginazione semplice (prev/next).
- Dato nessun risultato, mostra empty state testuale (polish vero è Fase 08).

### 7.2 — JSON viewer nel dettaglio
**Comportamenti attesi:**
- Nella pagina `/bills/:id`, sotto la form, sezione collassabile "Dettaglio completo (JSON)".
- Quando espansa, mostra `raw_extraction` con syntax highlighting e tree espandibile/collassabile per livello.
- Usa una libreria leggera (es. `vue-json-pretty` o componente custom).

### 7.3 — Download JSON
**Comportamenti attesi:**
- Bottone "Scarica JSON" punta a `GET /api/v1/bills/:id/raw` (via `downloadRawUrl`).
- Il browser scarica `bill-{id}.json`.

### 7.4 — Navigazione
**Comportamenti attesi:**
- Link "Lista" in header porta a `/bills`.
- Click su riga lista naviga a `/bills/:id`.

### 7.5 — Test Vitest
**Comportamenti attesi (test):**
- `BillsListPage` — filtri scatenano nuova fetch; empty state se lista vuota.
- `JsonViewer` — renderizza chiavi/valori, espande/collassa.
- `downloadRawUrl` — genera URL corretto con `API_BASE`.

## Deliverable
- [ ] `pages/bills/index.vue` (lista + filtri + paginazione)
- [ ] `components/JsonViewer.vue` (o integrazione libreria scelta)
- [ ] `components/BillsTable.vue`
- [ ] Bottone download nel dettaglio
- [ ] Test Vitest (≥ 3) verdi

## Stato del mondo all'uscita
- App funzionalmente completa: upload, estrazione, visualizzazione, correzione, lista, download.
- Tutte le funzionalità core di PROJECT.md sono coperte.
- Pronti per polish UI (Fase 08, opzionale) o README (Fase 09).
