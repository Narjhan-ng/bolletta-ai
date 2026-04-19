# Fase 08 — UI Polish (opzionale)

## Metadata
- **ID:** 08
- **Priorità:** nice-to-have
- **Dipende da:** 07
- **Produce per:** 09
- **Sezioni CONTRACTS rilevanti:** Naming, Struttura cartelle
- **SALTABILE:** sì, senza impatto sulle fasi core. Se il tempo stringe, passare direttamente alla Fase 09.

## Stato del mondo all'ingresso
- App funzionalmente completa ma UI minimale.

## Task

### 8.1 — Design system minimale
**Comportamenti attesi:**
- Palette coerente definita in `tailwind.config` (o tramite `@theme` di Tailwind 4): primario, superfici, testo, feedback (success/error/warning).
- Tipografia: 1 font principale, 3-4 scale, line-height armonici.
- Componenti base (`Button`, `FormField`, `Alert`) aggiornati con varianti coerenti.

### 8.2 — Drop-zone curata
**Comportamenti attesi:**
- Area di drop visibile con bordo tratteggiato, icona, testo esplicativo.
- Stato hover e drag-over con cambio colore/scala sottile.
- Preview del file caricato: nome, size, icona per tipo (PDF/immagine), thumbnail se immagine.
- Bottone "Rimuovi" prima di inviare.

### 8.3 — Stati di caricamento
**Comportamenti attesi:**
- Durante l'estrazione (secondi), mostra skeleton o progress indicato con messaggio rassicurante ("Sto leggendo la bolletta...").
- Transizione dal loading al contenuto senza salti di layout.

### 8.4 — Empty / error state
**Comportamenti attesi:**
- Lista vuota: icona + testo + call-to-action "Carica la prima bolletta".
- Estrazione fallita: icona + messaggio + bottone "Riprova" / "Carica altro file".
- Errore rete: banner persistente con retry.

### 8.5 — Micro-interazioni
**Comportamenti attesi:**
- Transizione sull'apertura/chiusura del JSON viewer.
- Feedback visivo al salvataggio form (flash verde, micro-animazione su bottone).
- Bottone "Copia JSON" con conferma "Copiato!".

### 8.6 — Responsive
**Comportamenti attesi:**
- Tablet: tutto visibile e usabile.
- Mobile: non rotto (layout impilato, form usabile, tabella scorrevole o card).

### 8.7 — Invocazione skill `ui-ux-check`
Al termine, invocare `ui-ux-check` per review sistematica; applicare fix su issues severity >= medium.

## Deliverable
- [ ] Tailwind config custom con palette/tipografia
- [ ] Drop-zone curata funzionante
- [ ] Skeleton/progress su upload
- [ ] Empty/error state illustrati
- [ ] Micro-interazioni su azioni chiave
- [ ] Responsive tablet (mobile non rotto)
- [ ] Report `ui-ux-check` con issue medium+ risolte

## Stato del mondo all'uscita
- App visivamente curata, pronta per demo al committente.
