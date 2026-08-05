export type RuoloMantra =
  | 'Por'
  | 'Dd'
  | 'Ds'
  | 'Dc'
  | 'B'
  | 'E'
  | 'M'
  | 'C'
  | 'W'
  | 'T'
  | 'A'
  | 'Pc'

/** I quattro reparti su cui si pianifica e si consuma il budget. */
export type Reparto = 'Porta' | 'Difesa' | 'Centrocampo' | 'Attacco'

export type Categoria = 'portiere' | 'movimento'

export interface Giocatore {
  id: string
  nome: string
  squadraSerieA?: string
  ruoli: RuoloMantra[]
  /** reparto su cui pesa economicamente l'acquisto: lo sceglie l'utente */
  repartoAddebito: Reparto
  prezzo: number
  timestamp: number
}

export interface ConfigLega {
  creditiTotali: number
  rosaMin: number
  rosaMax: number
  portieriMin: number
  portieriMax: number
  movimentoMin: number
  movimentoMax: number
  numeroSquadre: number
}

/**
 * Il budget si pianifica in crediti, non in percentuale: durante l'asta si
 * ragiona in crediti, e la percentuale resta un dato derivato mostrato a lato.
 * Vincolo: la somma dei quattro reparti è sempre `config.creditiTotali`.
 */
export interface PianoReparto {
  reparto: Reparto
  crediti: number
}

export interface SlotModulo {
  id: string
  ruoliAmmessi: RuoloMantra[]
  x: number
  y: number
  etichetta: string
}

export interface Modulo {
  id: string
  nome: string
  slot: SlotModulo[]
}

export interface StatoApp {
  config: ConfigLega
  piano: PianoReparto[]
  rosa: Giocatore[]
  astaAvviata: boolean
  moduloAttivo: string
  schieramento: Record<string, string | null>
}

/* ---------- Listone (§9) ---------- */

export interface VoceListone {
  id?: number
  nome: string
  squadra?: string
  ruoli: RuoloMantra[]
  quotaMantra?: number
  fvmMantra?: number
  nomeNormalizzato: string
}

export interface Listone {
  voci: VoceListone[]
  importatoIl: number
  nomeFile: string
  stagione?: string
}
