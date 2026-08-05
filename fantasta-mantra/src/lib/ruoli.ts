import type { Reparto, RuoloMantra } from './tipi'

/** I 12 ruoli Mantra nell'ordine di visualizzazione. */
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

/**
 * I quattro reparti su cui si pianifica il budget.
 * In Mantra il modulo si sceglie durante l'asta, quindi un budget per singolo
 * ruolo sarebbe una gabbia: si ragiona per reparto e il ruolo resta libero.
 */
export const REPARTI: Reparto[] = ['Porta', 'Difesa', 'Centrocampo', 'Attacco']

export const REPARTO_DI: Record<RuoloMantra, Reparto> = {
  Por: 'Porta',
  Dd: 'Difesa',
  Ds: 'Difesa',
  Dc: 'Difesa',
  B: 'Difesa',
  E: 'Centrocampo',
  M: 'Centrocampo',
  C: 'Centrocampo',
  W: 'Attacco',
  T: 'Attacco',
  A: 'Attacco',
  Pc: 'Attacco',
}

export const RUOLI_PER_REPARTO: Record<Reparto, RuoloMantra[]> = {
  Porta: ['Por'],
  Difesa: ['Dd', 'Ds', 'Dc', 'B'],
  Centrocampo: ['E', 'M', 'C'],
  Attacco: ['W', 'T', 'A', 'Pc'],
}

/** I reparti toccati da un elenco di ruoli, nell'ordine canonico. */
export function repartiDeiRuoli(ruoli: RuoloMantra[]): Reparto[] {
  const presenti = new Set(ruoli.map((r) => REPARTO_DI[r]))
  return REPARTI.filter((rep) => presenti.has(rep))
}

export interface StileColore {
  /** chip o card pieni */
  pieno: string
  /** chip in outline */
  outline: string
  /** barra di avanzamento */
  barra: string
  /** testo colorato su fondo neutro */
  testo: string
}

const GIALLO: StileColore = {
  pieno: 'bg-amber-400 text-amber-950 border-amber-400',
  outline: 'border-amber-400/70 text-amber-600 dark:text-amber-300',
  barra: 'bg-amber-400',
  testo: 'text-amber-600 dark:text-amber-300',
}
const VERDE: StileColore = {
  pieno: 'bg-emerald-500 text-white border-emerald-500',
  outline: 'border-emerald-500/70 text-emerald-700 dark:text-emerald-300',
  barra: 'bg-emerald-500',
  testo: 'text-emerald-700 dark:text-emerald-300',
}
const AZZURRO: StileColore = {
  pieno: 'bg-sky-500 text-white border-sky-500',
  outline: 'border-sky-500/70 text-sky-700 dark:text-sky-300',
  barra: 'bg-sky-500',
  testo: 'text-sky-700 dark:text-sky-300',
}
const VIOLA: StileColore = {
  pieno: 'bg-violet-500 text-white border-violet-500',
  outline: 'border-violet-500/70 text-violet-700 dark:text-violet-300',
  barra: 'bg-violet-500',
  testo: 'text-violet-700 dark:text-violet-300',
}
const ROSSO: StileColore = {
  pieno: 'bg-rose-500 text-white border-rose-500',
  outline: 'border-rose-500/70 text-rose-700 dark:text-rose-300',
  barra: 'bg-rose-500',
  testo: 'text-rose-700 dark:text-rose-300',
}

/**
 * Colore del singolo ruolo. Ala e trequartista restano viola anche se ai fini
 * del budget stanno in Attacco: sul campetto distinguere W/T da A/Pc a colpo
 * d'occhio serve più della coerenza col riquadro del budget.
 */
export const COLORE_RUOLO: Record<RuoloMantra, StileColore> = {
  Por: GIALLO,
  Dd: VERDE,
  Ds: VERDE,
  Dc: VERDE,
  B: VERDE,
  E: AZZURRO,
  M: AZZURRO,
  C: AZZURRO,
  W: VIOLA,
  T: VIOLA,
  A: ROSSO,
  Pc: ROSSO,
}

export const COLORE_REPARTO: Record<Reparto, StileColore> = {
  Porta: GIALLO,
  Difesa: VERDE,
  Centrocampo: AZZURRO,
  Attacco: ROSSO,
}

export const stileRuolo = (r: RuoloMantra): StileColore => COLORE_RUOLO[r]

/** Un ruolo è valido se è uno dei 12 canonici. */
export const isRuoloMantra = (v: string): v is RuoloMantra =>
  (RUOLI as string[]).includes(v)

export const isReparto = (v: string): v is Reparto => (REPARTI as string[]).includes(v)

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
