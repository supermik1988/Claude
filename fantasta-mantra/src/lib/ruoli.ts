import type { Reparto, RuoloMantra } from './tipi'

/** I 12 ruoli Mantra nell'ordine di visualizzazione (§2). */
export const RUOLI: RuoloMantra[] = [
  'Por',
  'Dd',
  'Ds',
  'Dc',
  'B',
  'E',
  'M',
  'C',
  'W',
  'T',
  'A',
  'Pc',
]

export const NOME_RUOLO: Record<RuoloMantra, string> = {
  Por: 'Portiere',
  Dd: 'Terzino destro',
  Ds: 'Terzino sinistro',
  Dc: 'Difensore centrale',
  B: 'Braccetto',
  E: 'Esterno basso',
  M: 'Mediano',
  C: 'Centrocampista',
  W: 'Ala',
  T: 'Trequartista',
  A: 'Attaccante',
  Pc: 'Punta centrale',
}

export const REPARTO_DI: Record<RuoloMantra, Reparto> = {
  Por: 'Portieri',
  Dd: 'Difesa',
  Ds: 'Difesa',
  Dc: 'Difesa',
  B: 'Difesa',
  E: 'Centrocampo',
  M: 'Centrocampo',
  C: 'Centrocampo',
  W: 'Trequarti',
  T: 'Trequarti',
  A: 'Attacco',
  Pc: 'Attacco',
}

export const REPARTI: Reparto[] = [
  'Portieri',
  'Difesa',
  'Centrocampo',
  'Trequarti',
  'Attacco',
]

export const RUOLI_PER_REPARTO: Record<Reparto, RuoloMantra[]> = {
  Portieri: ['Por'],
  Difesa: ['Dd', 'Ds', 'Dc', 'B'],
  Centrocampo: ['E', 'M', 'C'],
  Trequarti: ['W', 'T'],
  Attacco: ['A', 'Pc'],
}

/**
 * Classi Tailwind per reparto. Il colore segue la tabella §2:
 * giallo portieri, verde difesa, azzurro centrocampo, viola trequarti, rosso attacco.
 */
export interface StileReparto {
  /** chip pieno (ruolo di addebito, slot occupato) */
  pieno: string
  /** chip in outline (ruolo secondario) */
  outline: string
  /** barra di avanzamento / accento */
  barra: string
  /** testo colorato su fondo neutro */
  testo: string
}

export const STILE_REPARTO: Record<Reparto, StileReparto> = {
  Portieri: {
    pieno: 'bg-amber-400 text-amber-950 border-amber-400',
    outline: 'border-amber-400/70 text-amber-600 dark:text-amber-300',
    barra: 'bg-amber-400',
    testo: 'text-amber-600 dark:text-amber-300',
  },
  Difesa: {
    pieno: 'bg-emerald-500 text-white border-emerald-500',
    outline: 'border-emerald-500/70 text-emerald-700 dark:text-emerald-300',
    barra: 'bg-emerald-500',
    testo: 'text-emerald-700 dark:text-emerald-300',
  },
  Centrocampo: {
    pieno: 'bg-sky-500 text-white border-sky-500',
    outline: 'border-sky-500/70 text-sky-700 dark:text-sky-300',
    barra: 'bg-sky-500',
    testo: 'text-sky-700 dark:text-sky-300',
  },
  Trequarti: {
    pieno: 'bg-violet-500 text-white border-violet-500',
    outline: 'border-violet-500/70 text-violet-700 dark:text-violet-300',
    barra: 'bg-violet-500',
    testo: 'text-violet-700 dark:text-violet-300',
  },
  Attacco: {
    pieno: 'bg-rose-500 text-white border-rose-500',
    outline: 'border-rose-500/70 text-rose-700 dark:text-rose-300',
    barra: 'bg-rose-500',
    testo: 'text-rose-700 dark:text-rose-300',
  },
}

export const stileRuolo = (r: RuoloMantra): StileReparto => STILE_REPARTO[REPARTO_DI[r]]

/** Un ruolo è valido se è uno dei 12 canonici. */
export const isRuoloMantra = (v: string): v is RuoloMantra =>
  (RUOLI as string[]).includes(v)

/**
 * Normalizza la capitalizzazione di un codice ruolo letto da file
 * (`DC` → `Dc`, `por` → `Por`, `pC` → `Pc`). Ritorna null se ignoto.
 */
export function normalizzaRuolo(raw: string): RuoloMantra | null {
  const pulito = raw.trim()
  if (!pulito) return null
  const match = RUOLI.find((r) => r.toLowerCase() === pulito.toLowerCase())
  return match ?? null
}
