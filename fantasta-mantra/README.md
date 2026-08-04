# Fantasta Mantra

Assistente personale per l'asta del fantacalcio in **modalità Mantra**: mobile-first,
offline-first, installabile come PWA. Nessun backend, nessun account, nessuna chiamata di
rete a runtime — tutti i dati restano sul telefono in `localStorage`.

Risponde in tempo reale alle quattro domande dell'asta:

1. quanti crediti mi restano;
2. **qual è la puntata massima che posso permettermi** senza compromettere la rosa minima;
3. quanti giocatori (e quanti portieri) mi mancano;
4. quanto budget resta su ciascuno dei 12 ruoli Mantra.

---

## Installazione sul telefono

1. Apri l'indirizzo dell'app nel browser del telefono.
2. **iPhone (Safari):** tocca *Condividi* → **Aggiungi a schermata Home**.
   **Android (Chrome):** menu ⋮ → **Installa app** (o *Aggiungi a schermata Home*).
3. Avviala dall'icona: parte a tutto schermo e **funziona completamente offline**.

Il primo avvio deve avvenire con la rete attiva (serve a scaricare e mettere in cache
l'app). Da lì in poi la connessione non serve più: utile, perché le sale d'asta hanno
quasi sempre rete pessima.

## Sviluppo

```bash
npm install
npm run dev        # server di sviluppo
npm test           # test unitari (Vitest) su calcoli, matching e listone
npm run build      # build di produzione in dist/
npm run preview    # serve la build (necessario per provare il service worker)
```

Per pubblicare in una sottocartella (es. GitHub Pages) imposta la base:

```bash
APP_BASE=/fantasta-mantra/ npm run build
```

## Come funziona

### Le regole della lega (tutte modificabili in Impostazioni)

| Parametro | Default |
|---|---|
| Crediti totali | 600 |
| Rosa | min 23 — max 34 |
| Portieri | min 2 — max 4 |
| Giocatori di movimento | min 21 — max 30 |
| Squadre | 12 (informativo) |

I vincoli **realmente vincolanti sono quelli di categoria** (portieri / movimento): tutti i
calcoli partono da lì, mai dal totale. Con 4 portieri e 0 giocatori di movimento in rosa,
ragionare sul totale direbbe che mancano 19 slot, mentre ne mancano **21** — e l'app
autorizzerebbe una puntata che rende impossibile completare la rosa.

### L'offerta massima sostenibile

È il numero grande in verde nella schermata Asta. Tiene da parte 1 credito per ogni slot
minimo che resterà scoperto **dopo** l'acquisto in corso, e dipende dalla **categoria** del
giocatore che stai comprando (un portiere non riduce la carenza di giocatori di movimento).
Quando i due valori divergono, sotto compare la riga *«su un portiere: X»*: meglio due
numeri onesti che un numero solo, sbagliato di un credito nel momento sbagliato.

### Ruolo di addebito

Un multiruolo (`Dc;B`, `Ds;E`) genera un'ambiguità: su quale budget pesa? Al momento
dell'inserimento scegli un **ruolo di addebito** (default: il primo selezionato). Solo
quello consuma budget; gli altri restano come tag.

In campo vale invece la **polivalenza reale**: un `Ds;E` addebitato su `E` resta comunque
schierabile come `Ds`.

### Il campetto

Gli 11 moduli Mantra ufficiali, con copertura calcolata tramite **matching massimo
bipartito** (cammini aumentanti) — un'assegnazione avida riporterebbe coperture inferiori a
quelle reali. Il carosello in alto ordina i moduli per copertura decrescente: il primo è
sempre quello che ti riesce meglio con la rosa che hai. Gli slot con **bordo rosso
tratteggiato** sono quelli che nessuno in rosa può coprire: sono ciò che devi comprare.

### Listone

Il listone ufficiale 2026/27 (494 calciatori, valori **Mantra**) è incluso nel bundle:
l'autocomplete funziona già al primo avvio, anche offline. Da Impostazioni puoi importare
un file `.xlsx` o `.csv` più recente scaricato da
`fantacalcio.it/quotazioni-fantacalcio`: il parser individua da solo la riga di
intestazione e mappa le colonne per nome, quindi regge sia la riga editoriale in cima sia
un ordine di colonne diverso.

Il listone vive in una chiave `localStorage` separata dallo stato d'asta: azzerare l'asta
non lo perde, e viceversa.

## Struttura

```
src/
  data/listone-mantra-2026-27.json   494 calciatori, valori Mantra
  lib/
    ruoli.ts       i 12 ruoli, reparti, colori
    moduli.ts      gli 11 moduli Mantra
    calcoli.ts     formule pure: aggregati, offerta massima, budget di ruolo
    matching.ts    matching massimo giocatori ↔ slot
    listone.ts     parsing xlsx/csv + ricerca
    storage.ts     backup JSON, validazione difensiva dello stato
  store/           Zustand + persist (stato d'asta, listone, UI)
  components/      card, griglia ruoli, sheet acquisto, campetto, panchina…
  screens/         Asta · Campo · Rosa · Budget · Impostazioni
```

## Note

- La dipendenza `xlsx` (SheetJS) sul registro npm è ferma alla 0.18.5 e ha advisory aperte.
  Serve solo a leggere un file che scegli tu, in locale sul telefono, e viene caricata a
  richiesta in un chunk separato. Per aggiornarla occorre il registro SheetJS ufficiale
  (`https://cdn.sheetjs.com`).
- Fuori scope in questa versione: crediti e rose delle altre 11 squadre, malus da
  schieramento fuori posizione, formazioni multiple, sincronizzazione fra dispositivi.
