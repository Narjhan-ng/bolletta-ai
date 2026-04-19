# SETUP — Far girare il progetto su una nuova macchina

Guida passo-passo da `git clone` al primo upload di una bolletta. Pensata per chi non ha mai visto il progetto.

> Cheat sheet comandi quotidiani: [`RUN.md`](./RUN.md). Architettura e motivazioni: [`README.md`](./README.md).

---

## 1. Prerequisiti

| Strumento | Versione minima | Come verificare |
|-----------|-----------------|-----------------|
| Node.js | 20.6 | `node -v` |
| pnpm | 10 | `pnpm -v` — se manca: `npm i -g pnpm` |
| PostgreSQL | 16 | via Docker (consigliato) o installazione nativa |
| Docker | — | opzionale, solo per DB via compose |
| Chiave API Gemini | — | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) — free tier sufficiente |

**Windows.** Tutti i comandi di questa guida funzionano in Git Bash, WSL, o PowerShell. Se usi cmd.exe la sintassi `cp` non esiste: usa `copy`.

---

## 2. Clone e install

```bash
git clone https://github.com/Narjhan-ng/bolletta-ai.git
cd bolletta-ai
pnpm install
```

`pnpm install` scarica dipendenze per tutti i workspace (`apps/api`, `apps/web`, `packages/shared`) in un colpo solo.

---

## 3. Configurazione environment

**Copia il template e inserisci la chiave Gemini:**

```bash
cp apps/api/.env.example apps/api/.env
```

Apri `apps/api/.env` in un editor e valorizza `GEMINI_API_KEY` con la chiave ottenuta da [aistudio.google.com](https://aistudio.google.com/apikey):

```
GEMINI_API_KEY=AIza...
```

> **Importante.** AdonisJS legge le env da `apps/api/.env`, **non** dal `.env` del root del repo. Mettere la chiave nel posto sbagliato produce l'errore `GEMINI_API_KEY is not set` al primo upload.

**APP_KEY (session/cookie signing).** Il template ha un valore placeholder. Per dev va bene così; in prod genera una nuova chiave casuale da 32+ caratteri.

**Frontend non richiede env in dev.** `apps/web` punta di default a `http://localhost:3333/api/v1` se non trova `NUXT_PUBLIC_API_BASE` — tieni il file fuori dal repo finché non serve.

---

## 4. Database

Scegli una delle due opzioni.

### Opzione A — Postgres via Docker (consigliata)

```bash
docker compose up -d postgres
```

Il compose file crea un container `bolletta-postgres` su porta 5432 con credenziali e database allineati al `.env.example` (`bolletta` / `bolletta` / `bolletta_ai`).

Verifica:
```bash
docker compose ps
# STATUS deve contenere "healthy"
```

### Opzione B — Postgres nativo

Se Postgres è già installato sulla macchina:

```sql
-- connettiti come superuser (postgres) e crea:
CREATE ROLE bolletta WITH LOGIN PASSWORD 'bolletta';
CREATE DATABASE bolletta_ai OWNER bolletta;
CREATE DATABASE bolletta_ai_test OWNER bolletta;
```

Su Windows il servizio si chiama tipicamente `postgresql-x64-18` (o simile). Controlla che sia avviato:

```powershell
Get-Service postgres*
```

---

## 5. Migrazioni

Crea lo schema applicando le migration Lucid:

```bash
pnpm --filter api exec node ace migration:run
```

Per il DB di test (necessario se vuoi lanciare `pnpm test` sul backend):

```bash
pnpm --filter api exec node ace migration:run --connection=test
```

---

## 6. Avvio

```bash
pnpm dev
```

Lancia API (:3333) e Web (:3000) in parallelo. Quando vedi `started HTTP server on localhost:3333` e il prompt Nuxt è verde:

- **Web:** http://localhost:3000
- **API health:** http://localhost:3333/health → `{"status":"ok"}`

Se vuoi lanciarli separati (dev quotidiano):

```bash
pnpm --filter api dev    # solo backend
pnpm --filter web dev    # solo frontend
```

---

## 7. Verifica end-to-end

1. Apri http://localhost:3000
2. Trascina un PDF di bolletta (luce o gas) nella drop-zone — oppure premi "Scegli file"
3. Clicca **Estrai** → dopo qualche secondo vieni reindirizzato a `/bills/<id>` con i campi estratti in form editabile e il JSON completo nel viewer collassabile
4. Vai su "Archivio" (link in alto) → la bolletta compare in tabella

**Test da terminale (salta CORS):**
```bash
curl -F "file=@/path/alla/tua/bolletta.pdf" http://localhost:3333/api/v1/bills
```
Risposta `201 Created` con il record JSON.

---

## 8. Test suite

```bash
pnpm test                    # tutti i workspace (75 test)
pnpm --filter api test       # Japa (backend, 32 test)
pnpm --filter web test       # Vitest (frontend, 43 test)
pnpm --filter shared test    # Vitest (Zod schemas, 30 test)
```

Gli integration test del backend girano contro `bolletta_ai_test` — assicurati di aver eseguito le migration sul DB di test (punto 5).

---

## 9. Troubleshooting

### `GEMINI_API_KEY is not set; cannot build default BillExtractor`
La chiave non è nel file giusto. Deve essere in **`apps/api/.env`**, non in un `.env` del root. Dopo averla messa, **riavvia** il dev server (le env sono lette al boot).

### `This model models/gemini-2.0-flash is no longer available to new users`
Versione vecchia del codice / env. Il default attuale è `gemini-2.5-flash`. Se il tuo `apps/api/.env` ha `GEMINI_MODEL=gemini-2.0-flash` esplicito, rimuovi la riga o cambiala in `gemini-2.5-flash`.

### CORS blocked by policy
Dovrebbe essere risolto di default (`@adonisjs/cors` è configurato). Se appare: verifica che `start/kernel.ts` registri il middleware cors e che `config/cors.ts` esista. In ultima istanza `pnpm --filter api exec node ace configure @adonisjs/cors` rigenera la config.

### `Cannot read properties of null (reading 'parentNode')` in UI
Errore Vue tipicamente causato da un crash di rendering upstream. Apri la Console browser e cerca il primo errore prima di questo — è quello che ha rotto il virtual DOM. Refresh con Ctrl+Shift+R dopo aver corretto il backend.

### Upload 422 `EXTRACTION_FAILED`
Gemini ha risposto ma fuori schema. Succede raramente con bollette reali. Il body della risposta contiene `details` con l'issue Zod specifico.

### Upload 422 `NOT_A_BILL`
Il modello ha classificato il file come non-bolletta. Verifica che il PDF sia davvero una bolletta luce/gas italiana e non uno scontrino/ricevuta generica.

### `pnpm dev` non parte
- Porta 3333 o 3000 occupata → chiudi il processo che la usa o cambia `PORT` in `apps/api/.env`.
- `node_modules` corrotto → `rm -rf node_modules && pnpm install`.

### Postgres non raggiungibile
- Docker: `docker compose ps` deve mostrare `healthy`. Altrimenti `docker compose logs postgres`.
- Nativo: verifica il servizio e che `apps/api/.env` punti alla porta giusta (default 5432).

---

## 10. Dopo il setup: dove guardare

- [`README.md`](./README.md) — cosa fa l'app, perché AI-first, architettura, scelta del modello, budget.
- [`RUN.md`](./RUN.md) — cheat sheet dei comandi quotidiani (build, test, DB reset, curl).
- [`PROJECT.md`](./PROJECT.md) — spec originale del test tecnico.
- [`phases/`](./phases) — piano di fasi del progetto (CONTRACTS, STATE, fasi atomiche).
