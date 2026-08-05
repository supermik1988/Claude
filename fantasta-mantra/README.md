# Fantasta Mantra

Assistente personale per l'asta del fantacalcio in **modalità Mantra**: mobile-first,
offline-first, installabile come PWA. Nessun backend, nessun account, nessuna chiamata di
rete a runtime — tutti i dati restano sul telefono in `localStorage`.

Risponde in tempo reale alle quattro domande dell'asta:

1. quanti crediti mi restano;
2. **qual è la puntata massima che posso permettermi** senza compromettere la rosa minima;
3. quanti giocatori (e quanti portieri) mi mancano;
4. quanto budget resta su ciascuno dei quattro reparti.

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

### Budget per reparto, non per ruolo

Il budget si pianifica su quattro reparti — **Porta** (Por), **Difesa** (Dd, Ds, Dc, B),
**Centrocampo** (E, M, C) e **Attacco** (W, T, A, Pc) — direttamente **in crediti**, con
la percentuale mostrata a lato come dato derivato. In Mantra il modulo si sceglie durante
l'asta, quindi fissare prima quanti giocatori prendere per ogni singolo ruolo sarebbe una
gabbia: i ruoli restano liberi e il vincolo è solo di spesa.

Un giocatore che tocca due reparti (`C;T` → Centrocampo o Attacco, `Ds;E` → Difesa o
Centrocampo) al momento dell'acquisto ti fa scegliere **da quale budget scalare i
crediti**, mostrando il residuo di entrambi. Un `Dc;B` sta tutto in Difesa e non chiede
nulla.

In campo vale invece la **polivalenza reale**: un `Ds;E` addebitato al Centrocampo resta
comunque schierabile come `Ds`. Il reparto di addebito serve solo alla contabilità.

### Riequilibrio automatico

Se un acquisto sfora il budget del suo reparto, l'app **riequilibra da sola**: il budget del
reparto sale a quanto ha realmente speso e la differenza arriva dagli altri, con la regola
descritta sotto. Un messaggio dice sempre cosa è stato spostato (*«Budget riequilibrato:
+30 difesa, −30 porta»*): il piano è dell'utente e non gli si riscrive niente di nascosto.

Il piano resta comunque modificabile a mano in qualsiasi momento, anche a riequilibrio
avvenuto.

### Pareggiare il budget a mano

Quando modifichi i reparti a mano e non sommano più al monte crediti, il pulsante
**Pareggia** sistema la differenza spostandola fra i reparti, con una regola sola: *nessun
reparto può scendere sotto quanto ci ha già speso*. Quei giocatori sono comprati e quel
budget è impegnato. È la stessa regola del riequilibrio automatico.

I crediti si prendono partendo dal **reparto più difensivo** che può ancora darli: se la
difesa ha già speso tutto si passa al centrocampo, e così via fino all'attacco. Il reparto
che hai appena modificato a mano viene intaccato per ultimo, per non disfare la cifra che
hai scritto. Se il pareggio non è possibile — perché in totale hai già speso più del monte
crediti — l'app te lo dice invece di far tornare i conti barando.

Nell'esempio: piano 50 / 60 / 110 / 380 con 60 crediti spesi in porta. Porti la porta a 60,
il totale va a 610, e i 10 in eccesso escono dalla difesa (che diventa 50). Se però anche la
difesa avesse già speso i suoi 60, resterebbe intatta e a pagare sarebbe il centrocampo.

Il cursore di ogni reparto si muove **solo per trascinamento**: un tocco sulla barra non
sposta niente. Un `<input type="range">` salterebbe al punto toccato, e in asta basta
sfiorarlo per stravolgere un budget senza accorgersene.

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
    ruoli.ts       i 12 ruoli, i 4 reparti, i colori
    moduli.ts      gli 11 moduli Mantra
    calcoli.ts     formule pure: aggregati, offerta massima, budget di reparto
    matching.ts    matching massimo giocatori ↔ slot
    listone.ts     parsing xlsx/csv + ricerca
    storage.ts     backup JSON, validazione e migrazione dello stato salvato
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
