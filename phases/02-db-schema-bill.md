# Fase 02 — Schema DB + modello Bill

## Metadata
- **ID:** 02
- **Priorità:** critical
- **Dipende da:** 01
- **Produce per:** 05
- **Sezioni CONTRACTS rilevanti:** Schema DB, Naming

## Stato del mondo all'ingresso
- `apps/api` avviabile, Postgres disponibile via Docker.
- `.env` configurato per connessione DB.

## Task

### 2.1 — Configurazione Lucid
**Comportamenti attesi:**
- Dato `config/database.ts`, quando l'app parte, allora la connessione default è `pg` con le credenziali da `.env`.
- Dato il comando `node ace migration:status`, quando eseguito, allora risponde senza errori di connessione.

### 2.2 — Migration `create_bills_table`
**Comportamenti attesi:**
- Data la migration, quando eseguo `node ace migration:run`, allora la tabella `bills` esiste con tutte le colonne previste in CONTRACTS.
- Data la tabella, quando ispeziono, allora `type` ha CHECK constraint sui valori `electricity`/`gas`.
- Data la tabella, quando ispeziono, allora esistono index su `type` e `supplier` (filtri lista).
- Dato `migration:rollback`, quando eseguito, allora la tabella viene droppata senza errori.

### 2.3 — Model `Bill` Lucid
**Comportamenti attesi:**
- Dato `app/models/bill.ts`, quando creo un'istanza con `Bill.create(payload)`, allora il record è persistito con UUID auto-generato e timestamp.
- Dato un record con `raw_extraction` jsonb, quando faccio `Bill.find(id)`, allora il campo è restituito come oggetto JS (non stringa).
- Dato il modello, quando istanzio con `type` non in enum, allora la INSERT fallisce (CHECK constraint).
- Dato un campo con case snake→camel, quando accedo da JS, allora il naming strategy di Lucid converte (`podPdr` ↔ `pod_pdr`).

### 2.4 — Test unitari modello
**Comportamenti attesi (test):**
- `test('should create bill with minimum required fields')` — passa con type/supplier/raw_extraction/source_file_path/source_mime_type/extraction_model/extraction_cost_eur.
- `test('should reject invalid type via DB constraint')` — expect throw.
- `test('should store and retrieve raw_extraction as object')` — round-trip.
- `test('should default updated_at on save')` — before < after.

## Deliverable
- [ ] Migration `create_bills_table.ts`
- [ ] Model `Bill` con colonne mappate e cast jsonb
- [ ] Test unitari modello (almeno i 4 sopra) verdi
- [ ] `node ace migration:run` e `migration:rollback` funzionanti

## Stato del mondo all'uscita
- Schema DB stabile secondo CONTRACTS.
- Model `Bill` pronto per uso nei controller (Fase 05).
