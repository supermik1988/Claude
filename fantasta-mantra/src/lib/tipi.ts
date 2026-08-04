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

export type Reparto = 'Portieri' | 'Difesa' | 'Centrocampo' | 'Trequarti' | 'Attacco'

export type Categoria = 'portiere' | 'movimento'

export interface Giocatore {
  id: string
  nome: string
  squadraSerieA?: string
  ruoli: RuoloMantra[]
  ruoloAddebito: RuoloMantra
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

export interface PianoRuolo {
  ruolo: RuoloMantra
  percentuale: number
  slotObiettivo: number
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
  piano: PianoRuolo[]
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
