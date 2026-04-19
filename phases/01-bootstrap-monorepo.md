# Fase 01 — Bootstrap monorepo

## Metadata
- **ID:** 01
- **Priorità:** critical
- **Dipende da:** —
- **Produce per:** tutte le fasi successive
- **Sezioni CONTRACTS rilevanti:** Struttura cartelle, Dipendenze, Variabili ambiente, Testing conventions

## Stato del mondo all'ingresso
- Repo vuoto tranne `PROJECT.md` e `phases/`.
- Nessuno stack installato.

## Task

### 1.1 — pnpm workspace
**Comportamenti attesi:**
- Dato il repo, quando eseguo `pnpm install` dalla root, allora installa le dipendenze di `apps/api` e `apps/web`.
- Dato `pnpm-workspace.yaml`, quando lo leggo, allora lista `apps/*` e `packages/*`.

### 1.2 — AdonisJS 6 in `apps/api`
**Comportamenti attesi:**
- Dato `apps/api`, quando eseguo `pnpm --filter api dev`, allora AdonisJS parte su `PORT` (default 3333).
- Dato un `GET /health`, quando chiamato, allora risponde `200 { status: 'ok' }`.

### 1.3 — Nuxt 4 + Tailwind 4 in `apps/web`
**Comportamenti attesi:**
- Dato `apps/web`, quando eseguo `pnpm --filter web dev`, allora Nuxt parte su porta 3000.
- Data una classe Tailwind in un componente, quando la pagina viene renderizzata, allora la classe è applicata.

### 1.4 — Docker Compose con Postgres 16
**Comportamenti attesi:**
- Dato `docker-compose.yml`, quando eseguo `docker compose up -d postgres`, allora un container Postgres 16 è in ascolto su `DB_PORT`.
- Dato il container, quando mi connetto con le credenziali da `.env`, allora la connessione riesce.

### 1.5 — Runner test: Japa (api) + Vitest (web)
**Comportamenti attesi:**
- Dato `apps/api`, quando eseguo `pnpm --filter api test`, allora esegue un test smoke (`should return ok for health`) e passa.
- Dato `apps/web`, quando eseguo `pnpm --filter web test`, allora esegue un test smoke su un componente stub e passa.

### 1.6 — `.env.example` + gitignore
**Comportamenti attesi:**
- Dato `.env.example`, quando lo leggo, allora contiene tutte le variabili elencate in CONTRACTS.
- Dato `.gitignore`, quando ispeziono, allora esclude `node_modules`, `.env`, `storage/bills/*`, `apps/*/build`, `apps/*/.nuxt`, `apps/*/.output`.

### 1.7 — Pacchetto `packages/shared` scaffold
**Comportamenti attesi:**
- Dato `packages/shared`, quando faccio `import type { BillType } from '@bolletta/shared'` da `api` o `web`, allora risolve (anche se il tipo è ancora vuoto/placeholder).

## Deliverable
- [ ] `pnpm-workspace.yaml` con `apps/*` e `packages/*`
- [ ] `apps/api` con endpoint `/health` + test smoke verde
- [ ] `apps/web` con pagina index + Tailwind funzionante + test smoke verde
- [ ] `docker-compose.yml` con servizio `postgres` (versione 16)
- [ ] `.env.example` completo
- [ ] `.gitignore` completo
- [ ] `packages/shared` con `package.json` e `index.ts` (esporta tipi placeholder)
- [ ] README minimale con istruzioni `docker compose up -d postgres && pnpm install && pnpm dev`

## Stato del mondo all'uscita
- Entrambe le app si avviano in dev.
- Postgres raggiungibile.
- Runner test configurati e con almeno 1 test verde ciascuno.
- Pronti per definire schema DB (Fase 02).
