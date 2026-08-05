import { CONFIG_DEFAULT, correggiSomma, pianoDefault } from './calcoli'
import { MODULO_DEFAULT } from './moduli'
import { REPARTI, REPARTO_DI, isReparto, isRuoloMantra } from './ruoli'
import type {
  ConfigLega,
  Giocatore,
  Listone,
  PianoReparto,
  Reparto,
  RuoloMantra,
  StatoApp,
} from './tipi'

export const CHIAVE_STATO = 'fantasta-mantra:stato'
export const CHIAVE_LISTONE = 'fantasta-mantra:listone'

export const VERSIONE_BACKUP = 2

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
    // Il listone è escluso per default: pesa e si rigenera da solo.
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

/* ---------------- Validazione difensiva dello stato ---------------- */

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

/**
 * Legge il piano budget, convertendo anche il vecchio formato per ruolo
 * (12 righe con percentuale) in quello per reparto in crediti.
 */
function leggiPiano(raw: unknown, config: ConfigLega): PianoReparto[] {
  if (!Array.isArray(raw) || raw.length === 0) return pianoDefault(config)

  const righe = raw as Array<Record<string, unknown>>

  // Formato corrente: { reparto, crediti }
  if (righe.some((r) => typeof r?.reparto === 'string')) {
    const perReparto = new Map<Reparto, number>()
    for (const r of righe) {
      if (typeof r.reparto !== 'string' || !isReparto(r.reparto)) continue
      perReparto.set(r.reparto, Math.max(0, num(r.crediti, 0)))
    }
    const piano = REPARTI.map((reparto) => ({
      reparto,
      crediti: perReparto.get(reparto) ?? 0,
    }))
    return correggiSomma(piano, config.creditiTotali)
  }

  // Formato precedente: { ruolo, percentuale } sui 12 ruoli Mantra.
  if (righe.some((r) => typeof r?.ruolo === 'string')) {
    const crediti = new Map<Reparto, number>(REPARTI.map((r) => [r, 0]))
    for (const r of righe) {
      const ruolo = r.ruolo
      if (typeof ruolo !== 'string' || !isRuoloMantra(ruolo)) continue
      const reparto = REPARTO_DI[ruolo]
      const quota = (config.creditiTotali * Math.max(0, num(r.percentuale, 0))) / 100
      crediti.set(reparto, (crediti.get(reparto) ?? 0) + quota)
    }
    const piano = REPARTI.map((reparto) => ({
      reparto,
      crediti: Math.round(crediti.get(reparto) ?? 0),
    }))
    return correggiSomma(piano, config.creditiTotali)
  }

  return pianoDefault(config)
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

    // Il reparto di addebito: quello salvato, altrimenti dedotto dal vecchio
    // `ruoloAddebito`, altrimenti dal primo ruolo.
    let reparto: Reparto
    if (typeof o.repartoAddebito === 'string' && isReparto(o.repartoAddebito)) {
      reparto = o.repartoAddebito
    } else if (typeof o.ruoloAddebito === 'string' && isRuoloMantra(o.ruoloAddebito)) {
      reparto = REPARTO_DI[o.ruoloAddebito as RuoloMantra]
    } else {
      reparto = REPARTO_DI[ruoli[0]]
    }

    out.push({
      id: typeof o.id === 'string' && o.id ? o.id : nuovoId(),
      nome,
      squadraSerieA: typeof o.squadraSerieA === 'string' ? o.squadraSerieA : undefined,
      ruoli,
      repartoAddebito: reparto,
      prezzo: Math.max(0, Math.round(num(o.prezzo, 0))),
      timestamp: num(o.timestamp, Date.now()),
    })
  }
  return out
}

export function leggiStato(raw: unknown): StatoApp {
  const o = (raw ?? {}) as Record<string, unknown>
  const config = leggiConfig(o.config)
  const rosa = leggiRosa(o.rosa)
  const idValidi = new Set(rosa.map((g) => g.id))
  const schieramentoRaw = (o.schieramento ?? {}) as Record<string, unknown>
  const schieramento: Record<string, string | null> = {}
  for (const [k, v] of Object.entries(schieramentoRaw)) {
    schieramento[k] = typeof v === 'string' && idValidi.has(v) ? v : null
  }
  return {
    config,
    piano: leggiPiano(o.piano, config),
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
