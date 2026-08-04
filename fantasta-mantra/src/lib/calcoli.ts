import { RUOLI } from './ruoli'
import type {
  Categoria,
  ConfigLega,
  Giocatore,
  PianoRuolo,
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

/** Piano budget di default (§5): percentuali → 100, slot → 26 (3 Por + 23 mov). */
export const PIANO_DEFAULT: PianoRuolo[] = [
  { ruolo: 'Por', percentuale: 7, slotObiettivo: 3 },
  { ruolo: 'Dd', percentuale: 6, slotObiettivo: 2 },
  { ruolo: 'Ds', percentuale: 6, slotObiettivo: 2 },
  { ruolo: 'Dc', percentuale: 9, slotObiettivo: 3 },
  { ruolo: 'B', percentuale: 3, slotObiettivo: 1 },
  { ruolo: 'E', percentuale: 7, slotObiettivo: 2 },
  { ruolo: 'M', percentuale: 6, slotObiettivo: 2 },
  { ruolo: 'C', percentuale: 9, slotObiettivo: 3 },
  { ruolo: 'W', percentuale: 12, slotObiettivo: 3 },
  { ruolo: 'T', percentuale: 10, slotObiettivo: 1 },
  { ruolo: 'A', percentuale: 13, slotObiettivo: 2 },
  { ruolo: 'Pc', percentuale: 12, slotObiettivo: 2 },
]

/** Un giocatore è portiere se e solo se 'Por' ∈ ruoli (§1). */
export const isPortiere = (g: Pick<Giocatore, 'ruoli'>): boolean => g.ruoli.includes('Por')

export const categoriaDi = (ruoli: RuoloMantra[]): Categoria =>
  ruoli.includes('Por') ? 'portiere' : 'movimento'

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

/** §6.1 + §6.3 — tutti gli aggregati globali. */
export function aggregati(rosa: Giocatore[], config: ConfigLega): Aggregati {
  const creditiSpesi = rosa.reduce((s, g) => s + g.prezzo, 0)
  const creditiResidui = config.creditiTotali - creditiSpesi

  const nGiocatori = rosa.length
  const nPortieri = rosa.filter(isPortiere).length
  const nMovimento = nGiocatori - nPortieri

  // Le carenze si calcolano per categoria, mai sul totale (§1).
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
 * §6.2 — offerta massima sostenibile per categoria.
 * Tiene da parte 1 credito per ogni slot minimo che resterà scoperto
 * DOPO questo acquisto; quali slot restano scoperti dipende dalla categoria.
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

/* ---------------- Budget per ruolo (§6.4) ---------------- */

export type MappaRuoli<T> = Record<RuoloMantra, T>

const mappaVuota = <T,>(v: T): MappaRuoli<T> =>
  Object.fromEntries(RUOLI.map((r) => [r, v])) as MappaRuoli<T>

/**
 * Budget in crediti per ciascun ruolo, con correzione dell'arrotondamento
 * sul ruolo con percentuale più alta: Σ budgetRuolo === creditiTotali sempre.
 */
export function budgetRuoli(piano: PianoRuolo[], config: ConfigLega): MappaRuoli<number> {
  const out = mappaVuota(0)
  for (const p of piano) {
    out[p.ruolo] = Math.round((config.creditiTotali * p.percentuale) / 100)
  }

  const somma = RUOLI.reduce((s, r) => s + out[r], 0)
  const delta = config.creditiTotali - somma
  if (delta !== 0 && piano.length > 0) {
    // Ruolo con percentuale più alta (a parità, il primo nell'ordine canonico).
    let target = piano[0]
    for (const p of piano) if (p.percentuale > target.percentuale) target = p
    out[target.ruolo] += delta
  }
  return out
}

export interface StatoRuolo {
  ruolo: RuoloMantra
  budget: number
  speso: number
  residuo: number
  /** percentuale 0..∞, già protetta dalla divisione per zero */
  utilizzo: number
  slotPresi: number
  slotObiettivo: number
  percentuale: number
  sforato: boolean
}

export function statiRuolo(
  rosa: Giocatore[],
  piano: PianoRuolo[],
  config: ConfigLega,
): MappaRuoli<StatoRuolo> {
  const budget = budgetRuoli(piano, config)
  const speso = mappaVuota(0)
  const slotPresi = mappaVuota(0)

  for (const g of rosa) {
    // La contabilità di ruolo usa SOLO il ruolo di addebito (§2.1).
    speso[g.ruoloAddebito] += g.prezzo
    slotPresi[g.ruoloAddebito] += 1
  }

  const perRuolo = new Map(piano.map((p) => [p.ruolo, p]))
  const out = {} as MappaRuoli<StatoRuolo>
  for (const r of RUOLI) {
    const p = perRuolo.get(r)
    const b = budget[r]
    out[r] = {
      ruolo: r,
      budget: b,
      speso: speso[r],
      residuo: b - speso[r],
      utilizzo: b > 0 ? (speso[r] / b) * 100 : 0,
      slotPresi: slotPresi[r],
      slotObiettivo: p?.slotObiettivo ?? 0,
      percentuale: p?.percentuale ?? 0,
      sforato: b - speso[r] < 0,
    }
  }
  return out
}

/** §6.6 — codifica colore dell'utilizzo di un budget di ruolo. */
export type LivelloUtilizzo = 'ok' | 'attenzione' | 'sforato'

export function livelloUtilizzo(utilizzo: number): LivelloUtilizzo {
  if (utilizzo >= 100) return 'sforato'
  if (utilizzo >= 70) return 'attenzione'
  return 'ok'
}

/**
 * §6.5 — ribilanciamento del piano sui crediti realmente residui.
 * I ruoli "aperti" (slot presi < slot obiettivo) si spartiscono i crediti
 * residui in proporzione alle percentuali attuali; i ruoli chiusi vedono
 * il budget azzerato a quanto già speso.
 */
export function ribilanciaPiano(
  rosa: Giocatore[],
  piano: PianoRuolo[],
  config: ConfigLega,
): PianoRuolo[] {
  const stati = statiRuolo(rosa, piano, config)
  const agg = aggregati(rosa, config)
  const creditiResidui = Math.max(0, agg.creditiResidui)

  const aperti = piano.filter((p) => stati[p.ruolo].slotPresi < p.slotObiettivo)
  const totalePesi = aperti.reduce((s, p) => s + p.percentuale, 0)

  const nuoviBudget = mappaVuota(0)
  for (const p of piano) {
    const speso = stati[p.ruolo].speso
    const aperto = stati[p.ruolo].slotPresi < p.slotObiettivo
    nuoviBudget[p.ruolo] =
      aperto && totalePesi > 0
        ? speso + Math.round((creditiResidui * p.percentuale) / totalePesi)
        : speso
  }

  // Se nessun ruolo è aperto (o i pesi sono nulli) i crediti residui non hanno
  // dove andare: si ripartiscono in modo uniforme, così Σ budget = creditiTotali.
  const sommaBudget = RUOLI.reduce((s, r) => s + nuoviBudget[r], 0)
  if (sommaBudget <= 0) {
    return piano.map((p) => ({ ...p, percentuale: p.percentuale }))
  }

  // Nuove percentuali dai nuovi budget, con correzione dell'arrotondamento a 100.
  const perc = mappaVuota(0)
  for (const r of RUOLI) perc[r] = Math.round((nuoviBudget[r] / sommaBudget) * 100)
  const sommaPerc = RUOLI.reduce((s, r) => s + perc[r], 0)
  const deltaPerc = 100 - sommaPerc
  if (deltaPerc !== 0) {
    let target: RuoloMantra = RUOLI[0]
    for (const r of RUOLI) if (perc[r] > perc[target]) target = r
    perc[target] = Math.max(0, perc[target] + deltaPerc)
  }

  return piano.map((p) => ({ ...p, percentuale: perc[p.ruolo] }))
}

/** Riscala le percentuali perché sommino esattamente a 100 (§7.3). */
export function normalizzaPiano(piano: PianoRuolo[]): PianoRuolo[] {
  const somma = piano.reduce((s, p) => s + p.percentuale, 0)
  if (somma <= 0) {
    // Piano tutto a zero: ripartizione uniforme, senza produrre NaN.
    const base = Math.floor(100 / piano.length)
    const out = piano.map((p) => ({ ...p, percentuale: base }))
    let resto = 100 - base * piano.length
    for (let i = 0; resto > 0; i++, resto--) out[i % out.length].percentuale += 1
    return out
  }
  const out = piano.map((p) => ({
    ...p,
    percentuale: Math.round((p.percentuale / somma) * 100),
  }))
  const delta = 100 - out.reduce((s, p) => s + p.percentuale, 0)
  if (delta !== 0) {
    let idx = 0
    for (let i = 0; i < out.length; i++) if (out[i].percentuale > out[idx].percentuale) idx = i
    out[idx].percentuale = Math.max(0, out[idx].percentuale + delta)
  }
  return out
}

/* ---------------- Validazione del form di acquisto (§7.2) ---------------- */

export interface EsitoValidazione {
  /** true se il salvataggio è consentito */
  valido: boolean
  /** errori bloccanti */
  errori: string[]
  /** avvisi non bloccanti */
  avvisi: string[]
  /** offerta massima applicabile alla categoria del giocatore */
  offertaMax: number
}

export interface BozzaAcquisto {
  nome: string
  ruoli: RuoloMantra[]
  ruoloAddebito: RuoloMantra | null
  prezzo: number | null
  idModifica?: string
}

export function validaAcquisto(
  bozza: BozzaAcquisto,
  rosa: Giocatore[],
  piano: PianoRuolo[],
  config: ConfigLega,
): EsitoValidazione {
  // In modifica il giocatore corrente non deve contare nei vincoli.
  const rosaBase = bozza.idModifica ? rosa.filter((g) => g.id !== bozza.idModifica) : rosa
  const agg = aggregati(rosaBase, config)
  const stati = statiRuolo(rosaBase, piano, config)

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

  // ----- avvisi (non bloccano) -----
  const nomeNorm = bozza.nome.trim().toLowerCase()
  if (nomeNorm && rosaBase.some((g) => g.nome.trim().toLowerCase() === nomeNorm)) {
    avvisi.push('Hai già un giocatore con questo nome in rosa')
  }

  if (bozza.ruoloAddebito && prezzo !== null && Number.isFinite(prezzo) && prezzo > 0) {
    const st = stati[bozza.ruoloAddebito]
    const residuoDopo = st.residuo - prezzo
    if (residuoDopo < 0) {
      avvisi.push(
        `Sfori il budget di ${bozza.ruoloAddebito} di ${Math.abs(residuoDopo)} crediti`,
      )
    }
    if (st.slotObiettivo > 0 && st.slotPresi >= st.slotObiettivo) {
      avvisi.push(
        `Hai già ${st.slotPresi}/${st.slotObiettivo} slot pianificati su ${bozza.ruoloAddebito}`,
      )
    }
  }

  // "Gli slot liberi di movimento sono esattamente pari ai movimento mancanti"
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

/** Formatta un numero intero di crediti. */
export const fmtCr = (n: number): string =>
  Number.isFinite(n) ? Math.trunc(n).toLocaleString('it-IT') : '—'

/** Formatta con un decimale (prezzo medio sostenibile). */
export const fmt1 = (n: number | null): string =>
  n === null || !Number.isFinite(n)
    ? '—'
    : n.toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
