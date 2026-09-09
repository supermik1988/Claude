# Analisi di fattibilità — Content Intelligence per Meta Ads

**Data:** 2026-09-09
**Obiettivo:** dato un nuovo cliente, analizzare i *video* dei suoi competitor
(non solo le numeriche) per capire quali contenuti funzionano e produrre un
**piano contenuti** che il cliente realizza e l'agenzia sponsorizza su Meta.

---

## 1. Verdetto

**Fattibile, e verificato sul campo** — non su carta. Durante l'analisi ho
eseguito la pipeline completa su un account reale (`@gymshark`) e ho ottenuto:

1. i 12 reel del profilo con views, like, commenti, durata, data e cover;
2. l'analisi **scena per scena di due video**, con hook, minutaggio dei tagli,
   presenza di testo a schermo, ruolo del prodotto, CTA e giudizio di
   replicabilità.

Estratto reale dell'output sul reel da 1,3M views (8 secondi):

> Durata media inquadratura: **1,0–1,2 secondi** (7 tagli in 8 secondi).
> Testo a schermo: **assente** → limite per un'ad a conversione, ottimo per TOF.
> Serve una schermata finale di 2–3s con logo + offerta + CTA.

Questo è esattamente il livello di lettura che serve per costruire un brief di
produzione. Il pezzo tecnicamente "difficile" del progetto — far capire a una
macchina *perché* un video funziona — è quindi **già risolto e disponibile**.

---

## 2. L'insight che cambia l'architettura: servono DUE fonti, non una

Le due domande sembrano la stessa ma non lo sono:

| Domanda | Fonte | Cosa misura |
|---|---|---|
| *Quali contenuti piacciono al pubblico?* | Reel/TikTok **organici** dei competitor | Attenzione, gradimento, condivisibilità |
| *Quali contenuti fanno vendere?* | **Meta Ad Library** (ads a pagamento) | Efficacia economica |

Un video organico virale può essere pessimo come inserzione (intrattiene, non
converte). Un'ad noiosa che gira da 8 mesi è quasi certamente profittevole:
**nessuno paga per mesi un annuncio che non rientra**.

La **longevità di un'inserzione è il proxy di performance più affidabile e
gratuito** che esista. Non serve conoscere spesa o ROAS del competitor: se
un'ad è attiva da 200 giorni, funziona. Se ne hanno 15 varianti dello stesso
angolo, la stanno scalando.

L'incrocio delle due fonti è il vero valore del sistema:

- Angolo che compare **sia** nell'organico virale **sia** nelle ads longeve
  → priorità massima nel piano contenuti.
- Angolo virale solo nell'organico → contenuto TOF, buono per costruire pubblici.
- Angolo solo nelle ads longeve → contenuto di conversione, spesso il più
  redditizio e il meno copiato dalla concorrenza.

---

## 3. La metrica di ranking (dove quasi tutti sbagliano)

**Non ordinare per views.** Le views assolute misurano soprattutto quanti
follower ha l'account, non quanto è buono il contenuto.

La metrica corretta è l'**outlier score**:

```
outlier_score = views_del_post / mediana_views_degli_ultimi_N_post_dello_stesso_account
```

Un reel da 40K views su un account che ne fa 5K di mediana (score 8,0) insegna
molto più di un reel da 900K su un account che ne fa 800K di mediana (score
1,1). Il primo ha fatto qualcosa di diverso; il secondo ha solo un pubblico
grande.

Si usa la **mediana** e non la media proprio perché i virali estremi
distorcono la media e finirebbero per alzare la propria stessa baseline.

### Trappola trovata nei dati reali

Nell'output di `@gymshark` ci sono coppie di reel con **caption identica e cover
identica** ma numeri opposti:

| Reel | Views |
|---|---|
| `Db3nkwKIDrX` | 4.851 |
| `Db3ncxQo-Qp` | 1.272.298 |

Stesso contenuto, pubblicato due volte (tipicamente collaborazioni: il post
appare sul profilo di entrambi gli account). Un sistema ingenuo classificherebbe
il primo come "flop da evitare" e il secondo come "vincente da copiare",
imparando una lezione inesistente.

**Va quindi implementata una deduplica** su hash della caption + somiglianza
della cover, tenendo la copia con i numeri più alti. Se ne trovate tre coppie
su dodici post, l'impatto sul ranking non è marginale.

---

## 4. Architettura proposta (6 stadi)

```
[1] DISCOVERY      chi sono i competitor
        │          input: lista del cliente + ricerca per nicchia
        ▼
[2] HARVEST        metadati di reel/TikTok + inserzioni attive
        │          organico: provider dati  |  ads: Meta Ad Library
        ▼
[3] RANK           deduplica → outlier score → top N candidati
        │          (qui si taglia: da ~200 video a ~15 da analizzare)
        ▼
[4] WATCH          analisi video vera: hook, tagli, testo, CTA, prodotto
        │          ← lo stadio costoso, per questo viene dopo il ranking
        ▼
[5] SYNTHESIZE     pattern ricorrenti tra i vincenti
        │          matrice formato × angolo, con le prove a supporto
        ▼
[6] ACTIVATE       piano editoriale + brief di produzione per il cliente
                   + struttura campagne Meta
```

Il punto architetturale importante è l'**ordine**: lo stadio 4 costa 10 crediti
o qualche centesimo *per video*, gli stadi 1–3 costano quasi nulla. Filtrare
prima di guardare riduce il costo di un ordine di grandezza rispetto ad
analizzare tutto e ordinare dopo.

---

## 5. Build vs Buy, stadio per stadio

| Stadio | Soluzione consigliata | Costo indicativo | Note |
|---|---|---|---|
| 1 Discovery | Lista dal cliente + `vidiq_ig_accounts_from_outliers` | 10 crediti/ricerca | Il cliente di solito i competitor li sa già |
| 2a Harvest organico | `vidiq_ig_profile_reels` (max 12 reel) o **Apify** per volume | ~1–1,88 $ / 1.000 reel | Apify necessario oltre i 12 reel/account |
| 2b Harvest ads | **Meta Ad Library API** — ufficiale, gratuita | 0 € | Vedi rischio §6.1 |
| 3 Rank | Codice nostro | 0 € | Deduplica + outlier score |
| 4 Watch | `vidiq_watch_shortform_content` | 10 crediti/video | Qualità verificata, ottima |
| 5 Synthesize | Codice nostro + LLM | pochi centesimi | Aggregazione dei pattern |
| 6 Activate | Codice nostro + Meta Marketing API | 0 € | Campagne create in PAUSA |

### Il collo di bottiglia: i crediti vidIQ

Verificato in sessione: **115 crediti disponibili, piano da 150/mese**
(reset 4 ottobre).

Costo di un audit completo per **un** cliente:

| Voce | Quantità | Crediti |
|---|---|---|
| Reel di 5 competitor | 5 × 5 | 25 |
| Analisi video dei top | 15 × 10 | 150 |
| **Totale per cliente** | | **175** |

**Un solo audit supera il piano mensile.** Questo è il vincolo economico
principale del progetto e va deciso prima di costruire (vedi §7).

---

## 6. Rischi e limiti — da leggere prima di iniziare

### 6.1 Copertura della Meta Ad Library API — DA VERIFICARE

Le fonti consultate **si contraddicono** e le pagine ufficiali sono risultate
irraggiungibili durante l'analisi:

- una fonte indica che l'API copre *"ads di qualsiasi tipo consegnate in UE o UK
  nell'ultimo anno"* (obbligo del Digital Services Act) → l'Italia rientra, le
  ads commerciali sarebbero accessibili;
- un'altra sostiene che l'API restituisca **solo** ads politiche e di temi
  sociali, mentre le ads commerciali sarebbero visibili solo dall'interfaccia web.

**Non do questo punto per risolto.** È il primo test da fare appena disponibile
un token: una chiamata a `ads_archive` con `ad_type=ALL` e
`ad_reached_countries=['IT']` su un brand commerciale noto. L'esito determina se
lo stadio 2b è gratuito o richiede un provider a pagamento.

Nota in ogni caso: per le ads **commerciali** Meta non pubblica né spesa né
impression (quei campi esistono solo per le ads politiche). Il segnale
utilizzabile resta la **longevità**, che è comunque il più importante.

### 6.2 Scraping: la linea da non superare

Instagram e TikTok vietano nei ToS l'accesso automatizzato tramite login.
Il rischio concreto non è teorico: è il **ban degli account**, spesso quelli del
cliente, con danno reputazionale immediato per l'agenzia.

La differenza pratica:

- **Provider con licenza** (Apify, EnsembleData, vidIQ): il rischio operativo e
  legale è sul loro contratto, non sui vostri account. Costo: pochi euro.
- **Scraper fatto in casa** con login o browser headless: risparmi qualche
  euro e ti assumi il rischio di bruciare account cliente.

Per un'agenzia che gestisce account altrui la scelta è obbligata. Il sistema va
quindi costruito **solo** su API ufficiali e provider con licenza.

### 6.3 Limite dei 12 reel

`vidiq_ig_profile_reels` restituisce al massimo 12 reel per account, senza
paginazione, e con i post fissati in cima (quindi non in ordine cronologico
puro). Per una baseline statisticamente solida servono almeno 30–50 post per
account → oltre i 12, serve Apify.

### 6.4 Quello che il sistema NON può fare

Va detto chiaramente al cliente per non vendere aspettative sbagliate:

- **Non si possono sponsorizzare i video dei competitor.** Sono contenuti
  protetti da diritto d'autore. Si estrae il *pattern* (formato, hook, ritmo,
  angolo), non il file.
- **Non si vedono spesa, ROAS o risultati** delle campagne dei competitor.
- **Non si vedono i pubblici** che i competitor targettizzano.
- L'outlier score misura l'attenzione, **non le vendite**. È un'ipotesi da
  testare in campagna, non una certezza.

---

## 7. Decisioni aperte

1. **Volume**: quanti clienti/mese e quanti competitor per cliente? Determina se
   basta vidIQ o serve Apify + un piano più capiente.
2. **Stadio 4**: comprare (vidIQ, qualità già verificata, ma vincolo crediti)
   oppure costruire una pipeline propria (transcript + rilevamento tagli + OCR +
   LLM su keyframe, pochi centesimi a video, ma più codice da mantenere e la
   questione download dei video da gestire).
3. **Output finale**: report PDF/web per il cliente, oppure anche creazione
   automatica delle campagne Meta in bozza?

---

## 8. Fonti

- [Instagram Reels Scraper · Apify](https://apify.com/hpix/ig-reels-scraper)
- [Instagram Scraper · Apify](https://apify.com/apify/instagram-scraper)
- [Best Instagram Data APIs: Pricing Compared (2026) · SocialCrawl](https://www.socialcrawl.dev/blog/best-instagram-data-apis-2026)
- [Best TikTok Data APIs: Pricing Compared (2026) · SocialCrawl](https://www.socialcrawl.dev/blog/best-tiktok-data-apis-2026)
- [Meta Ad Library API](https://www.facebook.com/ads/library/api)
- [Meta Ad Library API Limitations · adlibrary.com](https://adlibrary.com/posts/meta-ad-library-api-limitations)
- Test diretti in sessione: `vidiq_ig_profile_reels`, `vidiq_watch_shortform_content`, `vidiq_balance`
