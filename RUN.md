# RUN — Comandi rapidi

Cheat sheet dei comandi più usati. Per setup/architettura vedi `README.md`.

## Setup (prima volta)

```bash
pnpm install
cp .env.example .env
# imposta GEMINI_API_KEY nel .env
```

**DB** (una delle due):
```bash
docker compose up -d postgres               # opzione A — Docker
```
```bash
# opzione B — Postgres nativo Windows (già installato nel progetto):
# role `bolletta`/pw `bolletta`, DB `bolletta_ai` + `bolletta_ai_test`
```

**Migrazioni:**
```bash
pnpm --filter api exec node ace migration:run
pnpm --filter api exec node ace migration:run --connection=test
```

## Dev

```bash
pnpm dev                          # api (:3333) + web (:3000) in parallelo
pnpm --filter api dev             # solo API
pnpm --filter web dev             # solo frontend
```

- API health: http://localhost:3333/health
- Web:        http://localhost:3000

## Test

```bash
pnpm test                         # tutti i workspace
pnpm --filter api test            # Japa (backend)
pnpm --filter web test            # Vitest (frontend)
pnpm --filter shared test         # Vitest (schemas)

# watch mode
pnpm --filter web exec vitest     # senza `run` → watch
pnpm --filter api exec node ace test --watch
```

## Build produzione

```bash
pnpm --filter api build           # .output/api
pnpm --filter web build           # .output/nuxt
```

## DB utility

```bash
# reset migrazioni (dev)
pnpm --filter api exec node ace migration:rollback --batch=0
pnpm --filter api exec node ace migration:run

# reset DB test
pnpm --filter api exec node ace migration:rollback --batch=0 --connection=test
pnpm --filter api exec node ace migration:run --connection=test
```

## API rapida (curl)

```bash
# upload
curl -F "file=@samples/a2a-luce.pdf" http://localhost:3333/api/v1/bills

# lista + filtri
curl "http://localhost:3333/api/v1/bills?type=electricity&supplier=Enel"

# dettaglio
curl http://localhost:3333/api/v1/bills/<id>

# raw JSON
curl -o raw.json http://localhost:3333/api/v1/bills/<id>/raw
```

## Phase-plan

```bash
# solo in Claude Code
/phase-plan status
/phase-plan exec <N>
/phase-plan complete <N>
```
