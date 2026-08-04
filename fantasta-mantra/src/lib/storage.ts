import { CONFIG_DEFAULT, PIANO_DEFAULT } from './calcoli'
import { MODULO_DEFAULT } from './moduli'
import { RUOLI, isRuoloMantra } from './ruoli'
import type { ConfigLega, Giocatore, Listone, PianoRuolo, StatoApp } from './tipi'

export const CHIAVE_STATO = 'fantasta-mantra:stato'
export const CHIAVE_LISTONE = 'fantasta-mantra:listone'

export const VERSIONE_BACKUP = 1

export interface Backup {
  app: 'fantasta-mantra'
  versione: number
  esportatoIl: string
  stato: StatoApp
  listone?: Listone | null
}

export function creaBackup(stato: StatoApp, listone?: Listone | null): Backup {
  return {
    app: 'fantasta-mantra',
    versione: VERSIONE_BACKUP,
    esportatoIl: new Date().toISOString(),
    stato,
    // Il listone è escluso per default (§9.4): pesa e si rigenera da solo.
    ...(listone ? { listone } : {}),
  }
}

export function scaricaBackup(backup: Backup): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const data = new Date().toISOString().slice(0, 10)
  a.href = url
  a.download = `fantasta-mantra-${data}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Il revoke immediato può interrompere il download su alcuni browser mobile.
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/* ---------------- Validazione difensiva del backup importato ---------------- */

const num = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback

function leggiConfig(raw: unknown): ConfigLega {
  const o = (raw ?? {}) as Record<string, unknown>
  return {
    creditiTotali: num(o.creditiTotali, CONFIG_DEFAULT.creditiTotali),
    rosaMin: num(o.rosaMin, CONFIG_DEFAULT.rosaMin),
    rosaMax: num(o.rosaMax, CONFIG_DEFAULT.rosaMax),
    portieriMin: num(o.portieriMin, CONFIG_DEFAULT.portieriMin),
    portieriMax: num(o.portieriMax, CONFIG_DEFAULT.portieriMax),
    movimentoMin: num(o.movimentoMin, CONFIG_DEFAULT.movimentoMin),
    movimentoMax: num(o.movimentoMax, CONFIG_DEFAULT.movimentoMax),
    numeroSquadre: num(o.numeroSquadre, CONFIG_DEFAULT.numeroSquadre),
  }
}

function leggiPiano(raw: unknown): PianoRuolo[] {
  if (!Array.isArray(raw)) return PIANO_DEFAULT.map((p) => ({ ...p }))
  const perRuolo = new Map<string, Record<string, unknown>>()
  for (const v of raw) {
    const o = v as Record<string, unknown>
    if (typeof o?.ruolo === 'string') perRuolo.set(o.ruolo, o)
  }
  // Il piano ha SEMPRE 12 elementi, nell'ordine canonico.
  return RUOLI.map((r) => {
    const o = perRuolo.get(r)
    const def = PIANO_DEFAULT.find((p) => p.ruolo === r)!
    return {
      ruolo: r,
      percentuale: Math.max(0, num(o?.percentuale, def.percentuale)),
      slotObiettivo: Math.max(0, Math.round(num(o?.slotObiettivo, def.slotObiettivo))),
    }
  })
}

function leggiRosa(raw: unknown): Giocatore[] {
  if (!Array.isArray(raw)) return []
  const out: Giocatore[] = []
  for (const v of raw) {
    const o = (v ?? {}) as Record<string, unknown>
    const nome = typeof o.nome === 'string' ? o.nome.trim() : ''
    const ruoli = Array.isArray(o.ruoli)
      ? o.ruoli.filter((r): r is string => typeof r === 'string').filter(isRuoloMantra)
      : []
    if (!nome || ruoli.length === 0) continue
    const addebito =
      typeof o.ruoloAddebito === 'string' &&
      isRuoloMantra(o.ruoloAddebito) &&
      ruoli.includes(o.ruoloAddebito)
        ? o.ruoloAddebito
        : ruoli[0]
    out.push({
      id: typeof o.id === 'string' && o.id ? o.id : nuovoId(),
      nome,
      squadraSerieA: typeof o.squadraSerieA === 'string' ? o.squadraSerieA : undefined,
      ruoli,
      ruoloAddebito: addebito,
      prezzo: Math.max(0, Math.round(num(o.prezzo, 0))),
      timestamp: num(o.timestamp, Date.now()),
    })
  }
  return out
}

export function leggiStato(raw: unknown): StatoApp {
  const o = (raw ?? {}) as Record<string, unknown>
  const rosa = leggiRosa(o.rosa)
  const idValidi = new Set(rosa.map((g) => g.id))
  const schieramentoRaw = (o.schieramento ?? {}) as Record<string, unknown>
  const schieramento: Record<string, string | null> = {}
  for (const [k, v] of Object.entries(schieramentoRaw)) {
    schieramento[k] = typeof v === 'string' && idValidi.has(v) ? v : null
  }
  return {
    config: leggiConfig(o.config),
    piano: leggiPiano(o.piano),
    rosa,
    astaAvviata: o.astaAvviata === true,
    moduloAttivo: typeof o.moduloAttivo === 'string' ? o.moduloAttivo : MODULO_DEFAULT,
    schieramento,
  }
}

export interface EsitoBackup {
  ok: boolean
  errore?: string
  stato?: StatoApp
  listone?: Listone
}

export function leggiBackup(testo: string): EsitoBackup {
  let dati: unknown
  try {
    dati = JSON.parse(testo)
  } catch {
    return { ok: false, errore: 'Il file non è un JSON valido.' }
  }
  const o = (dati ?? {}) as Record<string, unknown>
  if (o.app !== 'fantasta-mantra' || !o.stato) {
    return { ok: false, errore: 'Questo file non sembra un backup di Fantasta Mantra.' }
  }
  const stato = leggiStato(o.stato)
  const listoneRaw = o.listone as Listone | undefined
  const listone =
    listoneRaw && Array.isArray(listoneRaw.voci) && listoneRaw.voci.length > 0
      ? listoneRaw
      : undefined
  return { ok: true, stato, listone }
}

/** UUID con fallback: crypto.randomUUID richiede un contesto sicuro. */
export function nuovoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
