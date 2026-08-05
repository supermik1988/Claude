import { REPARTI, REPARTO_DI, repartiDeiRuoli } from './ruoli'
import type {
  Categoria,
  ConfigLega,
  Giocatore,
  PianoReparto,
  Reparto,
  RuoloMantra,
} from './tipi'

export const CONFIG_DEFAULT: ConfigLega = {
  creditiTotali: 600,
  rosaMin: 23,
  rosaMax: 34,
  portieriMin: 2,
  portieriMax: 4,
  movimentoMin: 21,
  movimentoMax: 30,
  numeroSquadre: 12,
}

/** Ripartizione di partenza in percentuale, su cui si costruisce il piano. */
const QUOTE_DEFAULT: Record<Reparto, number> = {
  Porta: 7,
  Difesa: 24,
  Centrocampo: 22,
  Attacco: 47,
}

/** Piano di default in crediti, adattato ai crediti totali della lega. */
export function pianoDefault(config: ConfigLega): PianoReparto[] {
  const grezzo = REPARTI.map((reparto) => ({
    reparto,
    crediti: Math.round((config.creditiTotali * QUOTE_DEFAULT[reparto]) / 100),
  }))
  return correggiSomma(grezzo, config.creditiTotali)
}

export const PIANO_DEFAULT: PianoReparto[] = pianoDefault(CONFIG_DEFAULT)

/** Un giocatore è portiere se e solo se 'Por' ∈ ruoli. */
export const isPortiere = (g: Pick<Giocatore, 'ruoli'>): boolean => g.ruoli.includes('Por')

export const categoriaDi = (ruoli: RuoloMantra[]): Categoria =>
  ruoli.includes('Por') ? 'portiere' : 'movimento'

/**
 * Reparto proposto per l'addebito: quello del primo ruolo selezionato.
 * Se i ruoli toccano più reparti (es. `C;T` → Centrocampo o Attacco) la scelta
 * finale è dell'utente.
 */
export function repartoProposto(ruoli: RuoloMantra[]): Reparto | null {
  return ruoli.length > 0 ? REPARTO_DI[ruoli[0]] : null
}

export interface Aggregati {
  creditiSpesi: number
  creditiResidui: number
  nGiocatori: number
  nPortieri: number
  nMovimento: number
  portieriMancanti: number
  movimentoMancanti: number
  slotMinimiMancanti: number
  slotPortieriLiberi: number
  slotMovimentoLiberi: number
  slotDisponibili: number
  prezzoMedioSostenibile: number | null
}

/** Aggregati globali della rosa. */
export function aggregati(rosa: Giocatore[], config: ConfigLega): Aggregati {
  const creditiSpesi = rosa.reduce((s, g) => s + g.prezzo, 0)
  const creditiResidui = config.creditiTotali - creditiSpesi

  const nGiocatori = rosa.length
  const nPortieri = rosa.filter(isPortiere).length
  const nMovimento = nGiocatori - nPortieri

  // Le carenze si calcolano per categoria, mai sul totale: con una rosa
  // sbilanciata verso i portieri il totale sottostima gli slot mancanti.
  const portieriMancanti = Math.max(0, config.portieriMin - nPortieri)
  const movimentoMancanti = Math.max(0, config.movimentoMin - nMovimento)
  const slotMinimiMancanti = portieriMancanti + movimentoMancanti

  const slotPortieriLiberi = Math.max(0, config.portieriMax - nPortieri)
  const slotMovimentoLiberi = Math.max(0, config.movimentoMax - nMovimento)
  // Rete di sicurezza: se l'utente altera i parametri, vince il vincolo più stretto.
  const slotDisponibili = Math.max(
    0,
    Math.min(config.rosaMax - nGiocatori, slotPortieriLiberi + slotMovimentoLiberi),
  )

  const prezzoMedioSostenibile =
    slotMinimiMancanti > 0 ? creditiResidui / slotMinimiMancanti : null

  return {
    creditiSpesi,
    creditiResidui,
    nGiocatori,
    nPortieri,
    nMovimento,
    portieriMancanti,
    movimentoMancanti,
    slotMinimiMancanti,
    slotPortieriLiberi,
    slotMovimentoLiberi,
    slotDisponibili,
    prezzoMedioSostenibile,
  }
}

/**
 * Offerta massima sostenibile per categoria.
 * Tiene da parte 1 credito per ogni slot minimo che resterà scoperto DOPO
 * questo acquisto; quali slot restano scoperti dipende dalla categoria.
 */
export function offertaMassima(agg: Aggregati, categoria: Categoria): number {
  const slotLiberiCat =
    categoria === 'portiere' ? agg.slotPortieriLiberi : agg.slotMovimentoLiberi
  if (slotLiberiCat <= 0 || agg.slotDisponibili <= 0) return 0

  const riserva =
    categoria === 'portiere'
      ? Math.max(0, agg.portieriMancanti - 1) + agg.movimentoMancanti
      : agg.portieriMancanti + Math.max(0, agg.movimentoMancanti - 1)

  return Math.max(0, agg.creditiResidui - riserva)
}

/* ---------------- Budget per reparto ---------------- */

export type MappaReparti<T> = Record<Reparto, T>

const mappaVuota = <T,>(v: T): MappaReparti<T> =>
  Object.fromEntries(REPARTI.map((r) => [r, v])) as MappaReparti<T>

/**
 * Porta la somma del piano esattamente a `totale`, scaricando la differenza
 * sul reparto col budget più alto. Il piano ha sempre i 4 reparti.
 */
export function correggiSomma(piano: PianoReparto[], totale: number): PianoReparto[] {
  const perReparto = new Map(piano.map((p) => [p.reparto, Math.max(0, Math.round(p.crediti))]))
  const out = REPARTI.map((reparto) => ({
    reparto,
    crediti: perReparto.get(reparto) ?? 0,
  }))
  const somma = out.reduce((s, p) => s + p.crediti, 0)
  const delta = totale - somma
  if (delta !== 0) {
    let idx = 0
    for (let i = 1; i < out.length; i++) if (out[i].crediti > out[idx].crediti) idx = i
    out[idx].crediti = Math.max(0, out[idx].crediti + delta)
  }
  return out
}

/** I reparti dal più difensivo al più offensivo. */
export const ORDINE_DIFENSIVO: Reparto[] = ['Porta', 'Difesa', 'Centrocampo', 'Attacco']

export interface Movimento {
  reparto: Reparto
  /** negativo se al reparto sono stati tolti crediti */
  delta: number
}

export interface EsitoPareggio {
  piano: PianoReparto[]
  movimenti: Movimento[]
  /** crediti che non è stato possibile sistemare (0 se il pareggio è riuscito) */
  nonSistemati: number
}

/**
 * Pareggia il piano al monte crediti spostando i crediti fra i reparti.
 *
 * Regola: nessun reparto può scendere sotto quanto ci si è già speso — i
 * giocatori sono comprati, quel budget è impegnato. Si toglie partendo dal
 * reparto più difensivo; se quello non può dare (o può dare solo in parte) si
 * passa al successivo. In caso di crediti da distribuire vale il contrario:
 * si parte dal più offensivo.
 *
 */
export interface OpzioniPareggio {
  /**
   * Reparti impostati a mano dall'utente: si intaccano solo dopo gli altri,
   * dal meno al più recente.
   */
  posticipati?: Reparto[]
  /**
   * Reparti che il pareggio non può toccare in nessun caso: la cifra è
   * dell'utente e vince su qualsiasi automatismo. Se il resto non basta,
   * la differenza resta scoperta e viene dichiarata in `nonSistemati`.
   */
  esclusi?: Reparto[]
}

export function pareggiaPiano(
  bozza: PianoReparto[],
  speso: MappaReparti<number>,
  creditiTotali: number,
  opzioni: OpzioniPareggio = {},
): EsitoPareggio {
  const posticipati = opzioni.posticipati ?? []
  const esclusi = opzioni.esclusi ?? []
  const crediti = new Map<Reparto, number>(
    REPARTI.map((r) => [
      r,
      Math.max(0, Math.round(bozza.find((p) => p.reparto === r)?.crediti ?? 0)),
    ]),
  )

  const somma = REPARTI.reduce((s, r) => s + crediti.get(r)!, 0)
  let differenza = somma - creditiTotali
  if (differenza === 0) {
    return { piano: pianoDa(crediti), movimenti: [], nonSistemati: 0 }
  }

  const eccesso = differenza > 0
  const base = (eccesso ? ORDINE_DIFENSIVO : [...ORDINE_DIFENSIVO].reverse()).filter(
    (r) => !esclusi.includes(r),
  )
  const intatti = base.filter((r) => !posticipati.includes(r))
  const toccati = base
    .filter((r) => posticipati.includes(r))
    .sort((a, b) => posticipati.indexOf(a) - posticipati.indexOf(b))
  const ordine = [...intatti, ...toccati]

  const movimenti: Movimento[] = []

  if (eccesso) {
    for (const r of ordine) {
      if (differenza <= 0) break
      const attuale = crediti.get(r)!
      // Il pavimento è quanto si è già speso: sotto non si scende.
      const disponibile = Math.max(0, attuale - Math.max(0, speso[r]))
      const tolto = Math.min(disponibile, differenza)
      if (tolto > 0) {
        crediti.set(r, attuale - tolto)
        differenza -= tolto
        movimenti.push({ reparto: r, delta: -tolto })
      }
    }
    return { piano: pianoDa(crediti), movimenti, nonSistemati: differenza }
  }

  // Mancano crediti: vanno tutti al primo reparto disponibile dell'ordine.
  const destinatario = ordine[0]
  if (!destinatario) {
    return { piano: pianoDa(crediti), movimenti, nonSistemati: differenza }
  }
  const aggiunto = -differenza
  crediti.set(destinatario, crediti.get(destinatario)! + aggiunto)
  movimenti.push({ reparto: destinatario, delta: aggiunto })
  return { piano: pianoDa(crediti), movimenti, nonSistemati: 0 }
}

const pianoDa = (crediti: Map<Reparto, number>): PianoReparto[] =>
  REPARTI.map((reparto) => ({ reparto, crediti: crediti.get(reparto) ?? 0 }))

/**
 * Riequilibrio automatico dopo un acquisto che sfora il budget del reparto.
 *
 * Il reparto sforato vede il budget salire a quanto ha realmente speso, e la
 * differenza viene presa dagli altri con la regola del pareggio: prima il più
 * difensivo che può darla, mai sotto il proprio speso. Ritorna `null` se non
 * c'è nulla da sistemare.
 *
 * Finché la spesa totale resta entro il monte crediti il riequilibrio riesce
 * sempre: i crediti da recuperare non possono superare quelli non ancora
 * impegnati dagli altri reparti.
 */
export function riequilibraDopoAcquisto(
  rosa: Giocatore[],
  piano: PianoReparto[],
  config: ConfigLega,
  reparto: Reparto,
  /** reparti impostati a mano: si intaccano per ultimi */
  fissati: Reparto[] = [],
): EsitoPareggio | null {
  const stati = statiReparto(rosa, piano, config)
  const sforamento = -stati[reparto].residuo
  if (sforamento <= 0) return null

  const speso = mappaVuota(0)
  for (const r of REPARTI) speso[r] = stati[r].speso

  const bozza = piano.map((p) =>
    p.reparto === reparto ? { ...p, crediti: stati[reparto].speso } : p,
  )
  // Il reparto sforato non si tocca (è appena stato coperto) e i reparti
  // impostati a mano si intaccano solo se non c'è altro da cui attingere.
  const esito = pareggiaPiano(bozza, speso, config.creditiTotali, {
    esclusi: [reparto],
    posticipati: fissati.filter((r) => r !== reparto),
  })

  return {
    ...esito,
    // Il primo movimento è l'aumento del reparto sforato: senza, il riepilogo
    // mostrato all'utente non tornerebbe.
    movimenti: [{ reparto, delta: sforamento }, ...esito.movimenti],
  }
}

/** Riscala il piano in proporzione perché sommi esattamente ai crediti totali. */
export function normalizzaPiano(piano: PianoReparto[], creditiTotali: number): PianoReparto[] {
  const somma = piano.reduce((s, p) => s + p.crediti, 0)
  if (somma <= 0) {
    const base = Math.floor(creditiTotali / REPARTI.length)
    return correggiSomma(
      REPARTI.map((reparto) => ({ reparto, crediti: base })),
      creditiTotali,
    )
  }
  return correggiSomma(
    piano.map((p) => ({ ...p, crediti: Math.round((p.crediti / somma) * creditiTotali) })),
    creditiTotali,
  )
}

export const sommaPiano = (piano: PianoReparto[]): number =>
  piano.reduce((s, p) => s + p.crediti, 0)

export interface StatoReparto {
  reparto: Reparto
  budget: number
  speso: number
  residuo: number
  /** percentuale del budget totale, dato derivato per la sola lettura */
  percentuale: number
  /** percentuale di budget consumata, protetta dalla divisione per zero */
  utilizzo: number
  giocatori: number
  sforato: boolean
}

export function statiReparto(
  rosa: Giocatore[],
  piano: PianoReparto[],
  config: ConfigLega,
): MappaReparti<StatoReparto> {
  const budget = mappaVuota(0)
  for (const p of piano) budget[p.reparto] = p.crediti

  const speso = mappaVuota(0)
  const giocatori = mappaVuota(0)
  for (const g of rosa) {
    // La contabilità usa SOLO il reparto di addebito scelto all'acquisto.
    speso[g.repartoAddebito] += g.prezzo
    giocatori[g.repartoAddebito] += 1
  }

  const out = {} as MappaReparti<StatoReparto>
  for (const r of REPARTI) {
    const b = budget[r]
    out[r] = {
      reparto: r,
      budget: b,
      speso: speso[r],
      residuo: b - speso[r],
      percentuale:
        config.creditiTotali > 0 ? Math.round((b / config.creditiTotali) * 100) : 0,
      utilizzo: b > 0 ? (speso[r] / b) * 100 : speso[r] > 0 ? 100 : 0,
      giocatori: giocatori[r],
      sforato: b - speso[r] < 0,
    }
  }
  return out
}

/** Codifica colore dell'utilizzo di un budget di reparto. */
export type LivelloUtilizzo = 'ok' | 'attenzione' | 'sforato'

export function livelloUtilizzo(utilizzo: number): LivelloUtilizzo {
  if (utilizzo >= 100) return 'sforato'
  if (utilizzo >= 70) return 'attenzione'
  return 'ok'
}

/**
 * Ribilanciamento sui crediti realmente residui: ogni reparto si tiene quanto
 * ha già speso e si spartisce ciò che resta in proporzione alle quote attuali.
 * È sempre un'azione esplicita dell'utente, mai automatica.
 */
export function ribilanciaPiano(
  rosa: Giocatore[],
  piano: PianoReparto[],
  config: ConfigLega,
): PianoReparto[] {
  const stati = statiReparto(rosa, piano, config)
  const agg = aggregati(rosa, config)
  const residui = Math.max(0, agg.creditiResidui)
  const totaleBudget = sommaPiano(piano)

  const nuovo = REPARTI.map((reparto) => {
    const quota = totaleBudget > 0 ? stati[reparto].budget / totaleBudget : 1 / REPARTI.length
    return { reparto, crediti: stati[reparto].speso + Math.round(residui * quota) }
  })
  // Lo scarto di arrotondamento si sistema con la stessa regola del pareggio,
  // così nessun reparto finisce sotto quanto ha già speso.
  const speso = mappaVuota(0)
  for (const r of REPARTI) speso[r] = stati[r].speso
  return pareggiaPiano(nuovo, speso, config.creditiTotali).piano
}

/**
 * Adatta il piano a un nuovo monte crediti, mantenendo le proporzioni.
 * Serve quando l'utente cambia i crediti totali in Impostazioni.
 */
export function adattaPiano(piano: PianoReparto[], creditiTotali: number): PianoReparto[] {
  return normalizzaPiano(piano, creditiTotali)
}

/* ---------------- Validazione del form di acquisto ---------------- */

export interface EsitoValidazione {
  valido: boolean
  errori: string[]
  avvisi: string[]
  /** offerta massima applicabile alla categoria del giocatore */
  offertaMax: number
}

export interface BozzaAcquisto {
  nome: string
  ruoli: RuoloMantra[]
  repartoAddebito: Reparto | null
  prezzo: number | null
  idModifica?: string
}

export function validaAcquisto(
  bozza: BozzaAcquisto,
  rosa: Giocatore[],
  piano: PianoReparto[],
  config: ConfigLega,
): EsitoValidazione {
  // In modifica il giocatore corrente non deve contare nei vincoli.
  const rosaBase = bozza.idModifica ? rosa.filter((g) => g.id !== bozza.idModifica) : rosa
  const agg = aggregati(rosaBase, config)
  const stati = statiReparto(rosaBase, piano, config)

  const errori: string[] = []
  const avvisi: string[] = []

  const categoria = categoriaDi(bozza.ruoli)
  const offertaMax = offertaMassima(agg, categoria)

  if (!bozza.nome.trim()) errori.push('Inserisci il nome del giocatore')
  if (bozza.ruoli.length === 0) errori.push('Seleziona almeno un ruolo')

  if (agg.nGiocatori >= config.rosaMax) {
    errori.push('Rosa completa: hai già ' + config.rosaMax + ' giocatori')
  } else if (bozza.ruoli.length > 0) {
    if (categoria === 'portiere' && agg.slotPortieriLiberi <= 0) {
      errori.push(`Hai già ${config.portieriMax} portieri, il massimo consentito`)
    }
    if (categoria === 'movimento' && agg.slotMovimentoLiberi <= 0) {
      errori.push(
        `Hai già ${config.movimentoMax} giocatori di movimento, il massimo consentito`,
      )
    }
  }

  const prezzo = bozza.prezzo
  if (prezzo === null || !Number.isFinite(prezzo)) {
    errori.push('Inserisci il prezzo')
  } else if (!Number.isInteger(prezzo) || prezzo < 1) {
    errori.push('Il prezzo deve essere un numero intero di almeno 1 credito')
  } else if (bozza.ruoli.length > 0 && prezzo > offertaMax) {
    const servono = agg.creditiResidui - offertaMax
    errori.push(
      `Non puoi permettertelo: ti servono almeno ${servono} crediti per completare la rosa minima`,
    )
  }

  // ----- avvisi (non bloccano mai l'acquisto) -----
  const nomeNorm = bozza.nome.trim().toLowerCase()
  if (nomeNorm && rosaBase.some((g) => g.nome.trim().toLowerCase() === nomeNorm)) {
    avvisi.push('Hai già un giocatore con questo nome in rosa')
  }

  if (bozza.repartoAddebito && prezzo !== null && Number.isFinite(prezzo) && prezzo > 0) {
    const st = stati[bozza.repartoAddebito]
    const residuoDopo = st.residuo - prezzo
    if (residuoDopo < 0) {
      // L'acquisto passa lo stesso: dopo il salvataggio il budget si
      // riequilibra da solo prendendo dagli altri reparti.
      avvisi.push(
        `Sfori il budget ${bozza.repartoAddebito.toLowerCase()} di ${Math.abs(residuoDopo)} crediti: verranno presi dagli altri reparti`,
      )
    }
  }

  if (
    agg.movimentoMancanti > 0 &&
    agg.slotDisponibili === agg.movimentoMancanti &&
    agg.portieriMancanti === 0
  ) {
    avvisi.push(
      `Ti restano ${agg.slotDisponibili} slot e ti servono ${agg.movimentoMancanti} giocatori di movimento: non puoi più permetterti un portiere`,
    )
  }

  return { valido: errori.length === 0, errori, avvisi, offertaMax }
}

/** Reparti fra cui l'utente può scegliere l'addebito, dati i ruoli selezionati. */
export const repartiSelezionabili = repartiDeiRuoli

/** Formatta un numero intero di crediti. */
export const fmtCr = (n: number): string =>
  Number.isFinite(n) ? Math.trunc(n).toLocaleString('it-IT') : '—'

/** Formatta con un decimale (prezzo medio sostenibile). */
export const fmt1 = (n: number | null): string =>
  n === null || !Number.isFinite(n)
    ? '—'
    : n.toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
