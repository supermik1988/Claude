import { MODULI, getModulo, lineaDiSlot } from './moduli'
import { REPARTO_DI } from './ruoli'
import type { Giocatore, Modulo, SlotModulo } from './tipi'

/**
 * §8.3 — compatibilità giocatore ↔ slot.
 * Si usa l'elenco COMPLETO dei ruoli, non il ruolo di addebito: quello serve
 * solo alla contabilità del budget.
 */
export function compatibile(g: Giocatore, slot: SlotModulo): boolean {
  return g.ruoli.some((r) => slot.ruoliAmmessi.includes(r))
}

export type Schieramento = Record<string, string | null>

/**
 * Matching massimo bipartito slot ↔ giocatori (algoritmo di Kuhn con cammini
 * aumentanti). Un'assegnazione avida non basta: §8.4.
 *
 * @param preferenza ordina i candidati di ogni slot; a parità di copertura
 *        determina *quale* giocatore finisce dove. Deterministico.
 * @param seme assegnazioni di partenza già valide, che il matching può
 *        comunque riorganizzare lungo un cammino aumentante.
 */
export function matchingMassimo(
  slot: SlotModulo[],
  giocatori: Giocatore[],
  seme?: Schieramento,
): Schieramento {
  const candidati = new Map<string, string[]>()
  for (const s of slot) {
    const ids = giocatori
      .filter((g) => compatibile(g, s))
      // Preferenza: prima i giocatori più costosi (i titolari), poi i meno
      // polivalenti (i jolly restano liberi per gli slot difficili).
      .sort(
        (a, b) =>
          b.prezzo - a.prezzo || a.ruoli.length - b.ruoli.length || (a.id < b.id ? -1 : 1),
      )
      .map((g) => g.id)
    candidati.set(s.id, ids)
  }

  const perSlot: Schieramento = {}
  const perGiocatore = new Map<string, string>()
  for (const s of slot) perSlot[s.id] = null

  // Seme: assegnazioni di partenza, applicate solo se ancora compatibili.
  if (seme) {
    for (const s of slot) {
      const gid = seme[s.id]
      if (!gid || perGiocatore.has(gid)) continue
      if (!candidati.get(s.id)!.includes(gid)) continue
      perSlot[s.id] = gid
      perGiocatore.set(gid, s.id)
    }
  }

  const prova = (slotId: string, visti: Set<string>): boolean => {
    for (const gid of candidati.get(slotId) ?? []) {
      if (visti.has(gid)) continue
      visti.add(gid)
      const occupante = perGiocatore.get(gid)
      if (occupante === undefined || prova(occupante, visti)) {
        perSlot[slotId] = gid
        perGiocatore.set(gid, slotId)
        return true
      }
    }
    return false
  }

  for (const s of slot) {
    if (perSlot[s.id] !== null) continue
    prova(s.id, new Set())
  }

  return perSlot
}

export interface Copertura {
  slotCoperti: number
  assegnazione: Schieramento
  slotScoperti: SlotModulo[]
}

/** §8.4 — quanti degli 11 slot la rosa riesce a coprire, in modo ottimale. */
export function copertura(rosa: Giocatore[], modulo: Modulo): Copertura {
  const assegnazione = matchingMassimo(modulo.slot, rosa)
  const slotScoperti = modulo.slot.filter((s) => assegnazione[s.id] === null)
  return {
    slotCoperti: modulo.slot.length - slotScoperti.length,
    assegnazione,
    slotScoperti,
  }
}

export interface VoceClassifica {
  modulo: Modulo
  slotCoperti: number
  slotScoperti: SlotModulo[]
}

/** Tutti gli 11 moduli ordinati per copertura decrescente (§8.5). */
export function classificaModuli(rosa: Giocatore[]): VoceClassifica[] {
  return MODULI.map((modulo) => {
    const c = copertura(rosa, modulo)
    return { modulo, slotCoperti: c.slotCoperti, slotScoperti: c.slotScoperti }
  }).sort((a, b) => b.slotCoperti - a.slotCoperti || a.modulo.id.localeCompare(b.modulo.id))
}

/** Uno slot è copribile se almeno un giocatore in rosa può occuparlo. */
export function slotCopribile(rosa: Giocatore[], slot: SlotModulo): boolean {
  return rosa.some((g) => compatibile(g, slot))
}

/**
 * §8.6 — riposizionamento al cambio di modulo.
 * Mantiene in campo il massimo numero di giocatori già schierati, preferendo
 * la stessa linea di gioco; chi non trova posto torna in panchina.
 */
export function riposiziona(
  rosa: Giocatore[],
  moduloNuovoId: string,
  moduloVecchioId: string,
  schieramento: Schieramento,
): { schieramento: Schieramento; inPanchina: Giocatore[] } {
  const nuovo = getModulo(moduloNuovoId)
  const vecchio = getModulo(moduloVecchioId)

  const perId = new Map(rosa.map((g) => [g.id, g]))
  const lineaPrecedente = new Map<string, string>()
  const schierati: Giocatore[] = []
  for (const s of vecchio.slot) {
    const gid = schieramento[s.id]
    if (!gid) continue
    const g = perId.get(gid)
    if (!g) continue
    schierati.push(g)
    lineaPrecedente.set(gid, lineaDiSlot(s.id))
  }

  // Pre-assegnazione: stesso id di slot, poi stessa linea di gioco.
  const seme: Schieramento = {}
  const usati = new Set<string>()
  for (const s of nuovo.slot) {
    const gid = schieramento[s.id]
    if (!gid || usati.has(gid)) continue
    const g = perId.get(gid)
    if (g && compatibile(g, s)) {
      seme[s.id] = gid
      usati.add(gid)
    }
  }
  for (const s of nuovo.slot) {
    if (seme[s.id]) continue
    const candidato = schierati.find(
      (g) => !usati.has(g.id) && lineaPrecedente.get(g.id) === lineaDiSlot(s.id) && compatibile(g, s),
    )
    if (candidato) {
      seme[s.id] = candidato.id
      usati.add(candidato.id)
    }
  }

  // Matching massimo sui soli giocatori già schierati: massimizza chi resta.
  const risultato = matchingMassimo(nuovo.slot, schierati, seme)

  const rimasti = new Set(Object.values(risultato).filter((v): v is string => v !== null))
  const inPanchina = schierati.filter((g) => !rimasti.has(g.id))

  return { schieramento: risultato, inPanchina }
}

/**
 * Riepilogo testuale dei ruoli scoperti: "1 Ds, 1 W/A".
 * Aggrega gli slot per etichetta mantenendo l'ordine del modulo.
 */
export function riepilogoScoperti(slotScoperti: SlotModulo[]): string {
  const conta = new Map<string, number>()
  for (const s of slotScoperti) {
    const et = s.etichetta === 'P' ? 'Por' : s.etichetta
    conta.set(et, (conta.get(et) ?? 0) + 1)
  }
  return [...conta.entries()].map(([et, n]) => `${n} ${et}`).join(', ')
}

/**
 * §8.7 — in quanti moduli un giocatore con questi ruoli coprirebbe uno slot
 * oggi scoperto. Serve al micro-feedback nel form di acquisto.
 */
export function moduliMigliorati(rosa: Giocatore[], ruoli: Giocatore['ruoli']): number {
  if (ruoli.length === 0) return 0
  const finto: Giocatore = {
    id: '__bozza__',
    nome: '',
    ruoli,
    repartoAddebito: REPARTO_DI[ruoli[0]],
    prezzo: 0,
    timestamp: 0,
  }
  let n = 0
  for (const m of MODULI) {
    const prima = copertura(rosa, m).slotCoperti
    const dopo = copertura([...rosa, finto], m).slotCoperti
    if (dopo > prima) n++
  }
  return n
}
