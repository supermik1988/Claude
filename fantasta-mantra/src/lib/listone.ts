import Papa from 'papaparse'
import { normalizzaRuolo } from './ruoli'
import type { Listone, RuoloMantra, VoceListone } from './tipi'
import listoneBundle from '../data/listone-mantra-2026-27.json'

/**
 * Normalizzazione dei nomi per la ricerca: niente accenti, niente punti,
 * tutto minuscolo. La STESSA funzione va usata sull'indice e sulla query,
 * altrimenti `dodo` non trova `Dodò`.
 */
export function normalizzaNome(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

interface VoceBundle {
  id?: number
  nome: string
  squadra?: string
  ruoloClassic?: string
  ruoli: string[]
  qtIniziale?: number
  qtAttuale?: number
  fvm?: number
}

interface FileBundle {
  stagione?: string
  voci: VoceBundle[]
}

const bundle = listoneBundle as FileBundle

/** Listone incluso nel bundle (§9.1), pronto al primo avvio. */
export function listonePredefinito(): Listone {
  const voci: VoceListone[] = bundle.voci.map((v) => ({
    id: v.id,
    nome: v.nome,
    squadra: v.squadra,
    ruoli: v.ruoli.map(normalizzaRuolo).filter((r): r is RuoloMantra => r !== null),
    quotaMantra: v.qtAttuale ?? v.qtIniziale,
    fvmMantra: v.fvm,
    nomeNormalizzato: normalizzaNome(v.nome),
  }))
  return {
    voci,
    importatoIl: 0,
    nomeFile: 'listone-mantra-2026-27.json',
    stagione: bundle.stagione,
  }
}

export const STAGIONE_PREDEFINITA = bundle.stagione ?? '2026/27'

/* ---------------- Ricerca (§9.5) ---------------- */

/**
 * Ricerca per prefisso e poi per sottostringa, a parità quotazione Mantra
 * decrescente. Massimo `limite` risultati.
 */
export function cerca(voci: VoceListone[], query: string, limite = 8): VoceListone[] {
  const q = normalizzaNome(query)
  if (q.length < 2) return []

  const iniziano: VoceListone[] = []
  const contengono: VoceListone[] = []
  for (const v of voci) {
    const i = v.nomeNormalizzato.indexOf(q)
    if (i === 0) iniziano.push(v)
    else if (i > 0) contengono.push(v)
  }

  const perQuota = (a: VoceListone, b: VoceListone) =>
    (b.quotaMantra ?? 0) - (a.quotaMantra ?? 0) || a.nome.localeCompare(b.nome, 'it')

  iniziano.sort(perQuota)
  contengono.sort(perQuota)
  return [...iniziano, ...contengono].slice(0, limite)
}

/* ---------------- Import di un listone aggiornato (§9.3) ---------------- */

export interface RigaScartata {
  riga: number
  motivo: string
  contenuto?: string
}

export interface RuoloIgnoto {
  nome: string
  codice: string
}

export interface EsitoImport {
  ok: boolean
  errore?: string
  intestazioniLette: string[]
  righeLette: number
  voci: VoceListone[]
  scartate: RigaScartata[]
  ruoliIgnoti: RuoloIgnoto[]
  nomeFile: string
}

/** Chiave di confronto per le intestazioni: minuscolo, senza spazi né punti. */
const chiaveIntestazione = (s: unknown): string =>
  String(s ?? '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/\./g, '')
    .trim()

/** Alias accettati per ciascun campo interno. Confronto sulla chiave sopra. */
const ALIAS: Record<string, string[]> = {
  id: ['id'],
  nome: ['nome', 'calciatore', 'giocatore'],
  squadra: ['squadra', 'team'],
  ruoloClassic: ['r', 'ruolo'],
  ruoli: ['rm', 'ruolim', 'ruolomantra', 'ruolimantra'],
  qtAttuale: ['qtam', 'qtattualem', 'quotazioneattualem'],
  qtIniziale: ['qtim', 'qtinizialem', 'quotazioneinizialem'],
  fvm: ['fvmm'],
}

export type MappaColonne = Partial<Record<keyof typeof ALIAS, number>>

/** Individua la riga di intestazione nelle prime 10 righe: deve avere Nome e RM. */
export function trovaIntestazioni(righe: unknown[][]): {
  indice: number
  intestazioni: string[]
  colonne: MappaColonne
} | null {
  const limite = Math.min(10, righe.length)
  for (let i = 0; i < limite; i++) {
    const riga = righe[i] ?? []
    const chiavi = riga.map(chiaveIntestazione)
    const colonne: MappaColonne = {}
    for (const [campo, alias] of Object.entries(ALIAS)) {
      const idx = chiavi.findIndex((c) => c !== '' && alias.includes(c))
      if (idx >= 0) colonne[campo as keyof typeof ALIAS] = idx
    }
    if (colonne.nome !== undefined && colonne.ruoli !== undefined) {
      return { indice: i, intestazioni: riga.map((c) => String(c ?? '')), colonne }
    }
  }
  return null
}

/** Parsing della cella RM: `Dc;B` → ['Dc','B'], con normalizzazione (§9.3). */
export function parseRuoli(cella: unknown): { ruoli: RuoloMantra[]; ignoti: string[] } {
  const testo = String(cella ?? '')
  const ruoli: RuoloMantra[] = []
  const ignoti: string[] = []
  for (const pezzo of testo.split(/[;,/|]/)) {
    const t = pezzo.trim()
    if (!t) continue
    const r = normalizzaRuolo(t)
    if (r) {
      if (!ruoli.includes(r)) ruoli.push(r)
    } else ignoti.push(t)
  }
  return { ruoli, ignoti }
}

const numero = (v: unknown): number | undefined => {
  if (v === null || v === undefined || v === '') return undefined
  const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'))
  return Number.isFinite(n) ? n : undefined
}

/** Converte le righe grezze (array di array) in voci di listone. */
export function righeAVoci(righe: unknown[][], nomeFile: string): EsitoImport {
  const testa = trovaIntestazioni(righe)
  if (!testa) {
    const prime = (righe[0] ?? []).map((c) => String(c ?? ''))
    return {
      ok: false,
      errore:
        'Non ho trovato la riga di intestazione: servono almeno le colonne "Nome" e "RM".',
      intestazioniLette: prime,
      righeLette: righe.length,
      voci: [],
      scartate: [],
      ruoliIgnoti: [],
      nomeFile,
    }
  }

  const { indice, intestazioni, colonne } = testa
  const voci: VoceListone[] = []
  const scartate: RigaScartata[] = []
  const ruoliIgnoti: RuoloIgnoto[] = []
  let righeLette = 0

  const cella = (riga: unknown[], campo: keyof typeof ALIAS): unknown => {
    const idx = colonne[campo]
    return idx === undefined ? undefined : riga[idx]
  }

  for (let i = indice + 1; i < righe.length; i++) {
    const riga = righe[i] ?? []
    if (riga.every((c) => c === null || c === undefined || String(c).trim() === '')) continue
    righeLette++

    const nome = String(cella(riga, 'nome') ?? '').trim()
    if (!nome) {
      scartate.push({ riga: i + 1, motivo: 'nome mancante' })
      continue
    }

    const { ruoli, ignoti } = parseRuoli(cella(riga, 'ruoli'))
    for (const codice of ignoti) ruoliIgnoti.push({ nome, codice })
    if (ruoli.length === 0) {
      scartate.push({ riga: i + 1, motivo: 'nessun ruolo Mantra riconosciuto', contenuto: nome })
      continue
    }

    voci.push({
      id: numero(cella(riga, 'id')),
      nome,
      squadra: String(cella(riga, 'squadra') ?? '').trim() || undefined,
      ruoli,
      // ⚠️ colonne Mantra (Qt.A M / Qt.I M / FVM M), mai quelle Classic.
      quotaMantra: numero(cella(riga, 'qtAttuale')) ?? numero(cella(riga, 'qtIniziale')),
      fvmMantra: numero(cella(riga, 'fvm')),
      nomeNormalizzato: normalizzaNome(nome),
    })
  }

  return {
    ok: voci.length > 0,
    errore: voci.length === 0 ? 'Nessuna riga valida trovata nel file.' : undefined,
    intestazioniLette: intestazioni,
    righeLette,
    voci,
    scartate,
    ruoliIgnoti,
    nomeFile,
  }
}

/** Legge un `.xlsx` (foglio `Tutti`, ignorando `Ceduti`) o un `.csv`. */
export async function parseFileListone(file: File): Promise<EsitoImport> {
  const nomeFile = file.name
  const estensione = nomeFile.toLowerCase().split('.').pop() ?? ''

  if (estensione === 'csv' || estensione === 'txt') {
    const testo = await file.text()
    // Auto-detect del separatore: i CSV italiani usano spesso il punto e virgola.
    const parsed = Papa.parse<string[]>(testo, { skipEmptyLines: true })
    return righeAVoci(parsed.data as unknown[][], nomeFile)
  }

  const XLSX = await import('xlsx')
  const buffer = await file.arrayBuffer()
  const wb = XLSX.read(buffer, { type: 'array' })
  const nomeFoglio =
    wb.SheetNames.find((n) => n.trim().toLowerCase() === 'tutti') ?? wb.SheetNames[0]
  if (!nomeFoglio) {
    return {
      ok: false,
      errore: 'Il file non contiene fogli leggibili.',
      intestazioniLette: [],
      righeLette: 0,
      voci: [],
      scartate: [],
      ruoliIgnoti: [],
      nomeFile,
    }
  }
  const righe = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[nomeFoglio], {
    header: 1,
    defval: null,
    raw: true,
  })
  return righeAVoci(righe, nomeFile)
}
