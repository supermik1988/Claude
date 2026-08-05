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
  return correggiSomma(nuovo, config.creditiTotali)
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
      avvisi.push(
        `Sfori il budget ${bozza.repartoAddebito.toLowerCase()} di ${Math.abs(residuoDopo)} crediti`,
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
