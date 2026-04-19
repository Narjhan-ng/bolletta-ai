# Fase 06 — Frontend: upload + form campi principali

## Metadata
- **ID:** 06
- **Priorità:** critical
- **Dipende da:** 05
- **Produce per:** 07
- **Sezioni CONTRACTS rilevanti:** Interfacce condivise, API conventions, Naming

## Stato del mondo all'ingresso
- API funzionante.
- `@bolletta/shared` fornisce tipi e `billFormSchema`.
- Nuxt 4 + Tailwind 4 pronti.

## Task

### 6.1 — Composable `useBillsApi`
**Comportamenti attesi:**
- `uploadBill(file: File): Promise<Bill>` — POST multipart, gestisce errori tipizzati (`INVALID_MIME`, `FILE_TOO_LARGE`, `NOT_A_BILL`, `EXTRACTION_FAILED`).
- `getBill(id)`, `updateBill(id, patch)`, `listBills(filters)`, `downloadRawUrl(id)` implementati.
- Usa `NUXT_PUBLIC_API_BASE` via `useRuntimeConfig`.

### 6.2 — Pagina `/` con drop-zone base
**Comportamenti attesi:**
- Dato un click su "Scegli file" oppure drag&drop, accetta pdf/jpg/png/webp.
- Dato file scelto, mostra nome + size + bottone "Estrai".
- Dato click "Estrai", chiama `uploadBill`, durante la chiamata mostra stato loading (testo semplice, il polish è Fase 08).
- Dato successo, naviga a `/bills/:id`.
- Dato errore, mostra messaggio user-friendly mappato dal code dell'errore.

### 6.3 — Pagina `/bills/:id` — form campi-vetrina editabile
**Comportamenti attesi:**
- Al mount, fetch bolletta e popola la form con tutti i campi-vetrina.
- Form validata client-side con `billFormSchema` (Zod) — errori mostrati inline.
- Bottone "Salva" chiama `updateBill` con il patch dei soli campi modificati (dirty).
- Dopo salvataggio, mostra indicatore "salvato" e ripristina stato non-dirty.
- Dato errore PATCH, mostra banner errore.

### 6.4 — Layout base e componenti
**Comportamenti attesi:**
- Layout con header minimale (titolo "Bolletta AI") + link "Nuova" / "Lista".
- Componenti `<FormField>`, `<Button>`, `<Alert>` riusabili (funzionali, niente design system, Fase 08 lo curerà).

### 6.5 — Test Vitest
**Comportamenti attesi (test):**
- `useBillsApi.uploadBill` — mappa errori HTTP a codici.
- `UploadPage` — click estrai invoca composable, mostra loading e naviga.
- `BillFormPage` — validazione Zod blocca submit; PATCH invocata solo con campi dirty.

## Deliverable
- [ ] `composables/useBillsApi.ts`
- [ ] `pages/index.vue` (upload)
- [ ] `pages/bills/[id].vue` (form)
- [ ] `components/FormField.vue`, `components/Button.vue`, `components/Alert.vue`
- [ ] Test Vitest (≥ 5) verdi

## Stato del mondo all'uscita
- Utente può caricare una bolletta, vedere i campi estratti e correggerli.
- Pronti per lista e JSON viewer (Fase 07).
