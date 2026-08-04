import type { Modulo } from './tipi'

/**
 * Gli 11 moduli Mantra (tavola Mantra Experience 2026/27), §8.2.
 * Ogni modulo ha esattamente 11 slot, di cui uno solo 'Por'.
 * y: 8 = portiere, ~25 = difesa, ~45 = centrocampo, ~65 = trequarti, ~82 = attacco.
 */
export const MODULI: Modulo[] = [
  {
    id: '3-4-3',
    nome: '3-4-3',
    slot: [
      { id: 'p', ruoliAmmessi: ['Por'], x: 50, y: 8, etichetta: 'P' },
      { id: 'd1', ruoliAmmessi: ['Dc'], x: 30, y: 25, etichetta: 'DC' },
      { id: 'd2', ruoliAmmessi: ['Dc'], x: 50, y: 25, etichetta: 'DC' },
      { id: 'd3', ruoliAmmessi: ['Dc', 'B'], x: 70, y: 25, etichetta: 'DC/B' },
      { id: 'm1', ruoliAmmessi: ['E'], x: 12, y: 45, etichetta: 'E' },
      { id: 'm2', ruoliAmmessi: ['M', 'C'], x: 38, y: 47, etichetta: 'M/C' },
      { id: 'm3', ruoliAmmessi: ['C'], x: 62, y: 47, etichetta: 'C' },
      { id: 'm4', ruoliAmmessi: ['E'], x: 88, y: 45, etichetta: 'E' },
      { id: 't1', ruoliAmmessi: ['W', 'A'], x: 26, y: 66, etichetta: 'W/A' },
      { id: 't2', ruoliAmmessi: ['W', 'A'], x: 74, y: 66, etichetta: 'W/A' },
      { id: 'a1', ruoliAmmessi: ['A', 'Pc'], x: 50, y: 82, etichetta: 'A/PC' },
    ],
  },

  {
    id: '3-4-1-2',
    nome: '3-4-1-2',
    slot: [
      { id: 'p', ruoliAmmessi: ['Por'], x: 50, y: 8, etichetta: 'P' },
      { id: 'd1', ruoliAmmessi: ['Dc'], x: 30, y: 25, etichetta: 'DC' },
      { id: 'd2', ruoliAmmessi: ['Dc'], x: 50, y: 25, etichetta: 'DC' },
      { id: 'd3', ruoliAmmessi: ['Dc', 'B'], x: 70, y: 25, etichetta: 'DC/B' },
      { id: 'm1', ruoliAmmessi: ['E'], x: 12, y: 45, etichetta: 'E' },
      { id: 'm2', ruoliAmmessi: ['M', 'C'], x: 38, y: 47, etichetta: 'M/C' },
      { id: 'm3', ruoliAmmessi: ['C'], x: 62, y: 47, etichetta: 'C' },
      { id: 'm4', ruoliAmmessi: ['E'], x: 88, y: 45, etichetta: 'E' },
      { id: 't1', ruoliAmmessi: ['T'], x: 50, y: 64, etichetta: 'T' },
      { id: 'a1', ruoliAmmessi: ['A', 'Pc'], x: 34, y: 80, etichetta: 'A/PC' },
      { id: 'a2', ruoliAmmessi: ['A', 'Pc'], x: 66, y: 80, etichetta: 'A/PC' },
    ],
  },

  {
    id: '3-4-2-1',
    nome: '3-4-2-1',
    slot: [
      { id: 'p', ruoliAmmessi: ['Por'], x: 50, y: 8, etichetta: 'P' },
      { id: 'd1', ruoliAmmessi: ['Dc'], x: 26, y: 25, etichetta: 'DC' },
      { id: 'd2', ruoliAmmessi: ['Dc'], x: 50, y: 25, etichetta: 'DC' },
      { id: 'd3', ruoliAmmessi: ['Dc', 'B'], x: 74, y: 25, etichetta: 'DC/B' },
      { id: 'm1', ruoliAmmessi: ['M'], x: 30, y: 44, etichetta: 'M' },
      { id: 'm2', ruoliAmmessi: ['M', 'C'], x: 55, y: 49, etichetta: 'M/C' },
      { id: 'm3', ruoliAmmessi: ['E'], x: 86, y: 44, etichetta: 'E' },
      { id: 'm4', ruoliAmmessi: ['E', 'W'], x: 12, y: 56, etichetta: 'E/W' },
      { id: 't1', ruoliAmmessi: ['T'], x: 34, y: 66, etichetta: 'T' },
      { id: 't2', ruoliAmmessi: ['T', 'A'], x: 64, y: 70, etichetta: 'T/A' },
      { id: 'a1', ruoliAmmessi: ['A', 'Pc'], x: 48, y: 82, etichetta: 'A/PC' },
    ],
  },

  {
    id: '3-5-2',
    nome: '3-5-2',
    slot: [
      { id: 'p', ruoliAmmessi: ['Por'], x: 50, y: 8, etichetta: 'P' },
      { id: 'd1', ruoliAmmessi: ['Dc'], x: 30, y: 25, etichetta: 'DC' },
      { id: 'd2', ruoliAmmessi: ['Dc'], x: 50, y: 25, etichetta: 'DC' },
      { id: 'd3', ruoliAmmessi: ['Dc', 'B'], x: 70, y: 25, etichetta: 'DC/B' },
      { id: 'm1', ruoliAmmessi: ['E', 'W'], x: 10, y: 56, etichetta: 'E/W' },
      { id: 'm2', ruoliAmmessi: ['M', 'C'], x: 36, y: 49, etichetta: 'M/C' },
      { id: 'm3', ruoliAmmessi: ['M'], x: 54, y: 42, etichetta: 'M' },
      { id: 'm4', ruoliAmmessi: ['C'], x: 74, y: 53, etichetta: 'C' },
      { id: 'm5', ruoliAmmessi: ['E'], x: 90, y: 45, etichetta: 'E' },
      { id: 'a1', ruoliAmmessi: ['A', 'Pc'], x: 34, y: 80, etichetta: 'A/PC' },
      { id: 'a2', ruoliAmmessi: ['A', 'Pc'], x: 66, y: 80, etichetta: 'A/PC' },
    ],
  },

  {
    id: '3-5-1-1',
    nome: '3-5-1-1',
    slot: [
      { id: 'p', ruoliAmmessi: ['Por'], x: 50, y: 8, etichetta: 'P' },
      { id: 'd1', ruoliAmmessi: ['Dc'], x: 30, y: 25, etichetta: 'DC' },
      { id: 'd2', ruoliAmmessi: ['Dc'], x: 50, y: 25, etichetta: 'DC' },
      { id: 'd3', ruoliAmmessi: ['Dc', 'B'], x: 70, y: 25, etichetta: 'DC/B' },
      { id: 'm1', ruoliAmmessi: ['M'], x: 36, y: 43, etichetta: 'M' },
      { id: 'm2', ruoliAmmessi: ['M'], x: 64, y: 43, etichetta: 'M' },
      { id: 'm3', ruoliAmmessi: ['C'], x: 50, y: 52, etichetta: 'C' },
      { id: 'm4', ruoliAmmessi: ['E', 'W'], x: 12, y: 60, etichetta: 'E/W' },
      { id: 'm5', ruoliAmmessi: ['E', 'W'], x: 88, y: 60, etichetta: 'E/W' },
      { id: 't1', ruoliAmmessi: ['T', 'A'], x: 50, y: 70, etichetta: 'T/A' },
      { id: 'a1', ruoliAmmessi: ['A', 'Pc'], x: 50, y: 84, etichetta: 'A/PC' },
    ],
  },

  {
    id: '4-3-3',
    nome: '4-3-3',
    slot: [
      { id: 'p', ruoliAmmessi: ['Por'], x: 50, y: 8, etichetta: 'P' },
      { id: 'd1', ruoliAmmessi: ['Dd'], x: 12, y: 25, etichetta: 'DD' },
      { id: 'd2', ruoliAmmessi: ['Dc'], x: 38, y: 25, etichetta: 'DC' },
      { id: 'd3', ruoliAmmessi: ['Dc'], x: 62, y: 25, etichetta: 'DC' },
      { id: 'd4', ruoliAmmessi: ['Ds'], x: 88, y: 25, etichetta: 'DS' },
      { id: 'm1', ruoliAmmessi: ['M', 'C'], x: 18, y: 47, etichetta: 'M/C' },
      { id: 'm2', ruoliAmmessi: ['M'], x: 50, y: 47, etichetta: 'M' },
      { id: 'm3', ruoliAmmessi: ['C'], x: 82, y: 47, etichetta: 'C' },
      { id: 't1', ruoliAmmessi: ['W', 'A'], x: 20, y: 68, etichetta: 'W/A' },
      { id: 't2', ruoliAmmessi: ['W', 'A'], x: 80, y: 68, etichetta: 'W/A' },
      { id: 'a1', ruoliAmmessi: ['A', 'Pc'], x: 50, y: 82, etichetta: 'A/PC' },
    ],
  },

  {
    id: '4-3-1-2',
    nome: '4-3-1-2',
    slot: [
      { id: 'p', ruoliAmmessi: ['Por'], x: 50, y: 8, etichetta: 'P' },
      { id: 'd1', ruoliAmmessi: ['Dd'], x: 12, y: 25, etichetta: 'DD' },
      { id: 'd2', ruoliAmmessi: ['Dc'], x: 38, y: 25, etichetta: 'DC' },
      { id: 'd3', ruoliAmmessi: ['Dc'], x: 62, y: 25, etichetta: 'DC' },
      { id: 'd4', ruoliAmmessi: ['Ds'], x: 88, y: 25, etichetta: 'DS' },
      { id: 'm1', ruoliAmmessi: ['M', 'C'], x: 18, y: 47, etichetta: 'M/C' },
      { id: 'm2', ruoliAmmessi: ['M'], x: 50, y: 47, etichetta: 'M' },
      { id: 'm3', ruoliAmmessi: ['C'], x: 82, y: 47, etichetta: 'C' },
      { id: 't1', ruoliAmmessi: ['T'], x: 50, y: 66, etichetta: 'T' },
      { id: 'a1', ruoliAmmessi: ['T', 'A', 'Pc'], x: 32, y: 80, etichetta: 'T/A/PC' },
      { id: 'a2', ruoliAmmessi: ['A', 'Pc'], x: 68, y: 80, etichetta: 'A/PC' },
    ],
  },

  {
    id: '4-4-2',
    nome: '4-4-2',
    slot: [
      { id: 'p', ruoliAmmessi: ['Por'], x: 50, y: 8, etichetta: 'P' },
      { id: 'd1', ruoliAmmessi: ['Dd'], x: 12, y: 25, etichetta: 'DD' },
      { id: 'd2', ruoliAmmessi: ['Dc'], x: 38, y: 25, etichetta: 'DC' },
      { id: 'd3', ruoliAmmessi: ['Dc'], x: 62, y: 25, etichetta: 'DC' },
      { id: 'd4', ruoliAmmessi: ['Ds'], x: 88, y: 25, etichetta: 'DS' },
      { id: 'm1', ruoliAmmessi: ['M', 'C'], x: 34, y: 44, etichetta: 'M/C' },
      { id: 'm2', ruoliAmmessi: ['C'], x: 64, y: 50, etichetta: 'C' },
      { id: 'm3', ruoliAmmessi: ['E'], x: 90, y: 46, etichetta: 'E' },
      { id: 'm4', ruoliAmmessi: ['E', 'W'], x: 12, y: 56, etichetta: 'E/W' },
      { id: 'a1', ruoliAmmessi: ['A', 'Pc'], x: 34, y: 78, etichetta: 'A/PC' },
      { id: 'a2', ruoliAmmessi: ['A', 'Pc'], x: 66, y: 78, etichetta: 'A/PC' },
    ],
  },

  {
    id: '4-1-4-1',
    nome: '4-1-4-1',
    slot: [
      { id: 'p', ruoliAmmessi: ['Por'], x: 50, y: 8, etichetta: 'P' },
      { id: 'd1', ruoliAmmessi: ['Dd'], x: 12, y: 25, etichetta: 'DD' },
      { id: 'd2', ruoliAmmessi: ['Dc'], x: 38, y: 25, etichetta: 'DC' },
      { id: 'd3', ruoliAmmessi: ['Dc'], x: 62, y: 25, etichetta: 'DC' },
      { id: 'd4', ruoliAmmessi: ['Ds'], x: 88, y: 25, etichetta: 'DS' },
      { id: 'm1', ruoliAmmessi: ['M'], x: 50, y: 42, etichetta: 'M' },
      { id: 'm2', ruoliAmmessi: ['C', 'T'], x: 32, y: 56, etichetta: 'C/T' },
      { id: 'm3', ruoliAmmessi: ['T'], x: 64, y: 56, etichetta: 'T' },
      { id: 'm4', ruoliAmmessi: ['E', 'W'], x: 10, y: 66, etichetta: 'E/W' },
      { id: 'm5', ruoliAmmessi: ['W'], x: 88, y: 66, etichetta: 'W' },
      { id: 'a1', ruoliAmmessi: ['A', 'Pc'], x: 50, y: 82, etichetta: 'A/PC' },
    ],
  },

  {
    id: '4-4-1-1',
    nome: '4-4-1-1',
    slot: [
      { id: 'p', ruoliAmmessi: ['Por'], x: 50, y: 8, etichetta: 'P' },
      { id: 'd1', ruoliAmmessi: ['Dd'], x: 12, y: 25, etichetta: 'DD' },
      { id: 'd2', ruoliAmmessi: ['Dc'], x: 38, y: 25, etichetta: 'DC' },
      { id: 'd3', ruoliAmmessi: ['Dc'], x: 62, y: 25, etichetta: 'DC' },
      { id: 'd4', ruoliAmmessi: ['Ds'], x: 88, y: 25, etichetta: 'DS' },
      { id: 'm1', ruoliAmmessi: ['M'], x: 40, y: 46, etichetta: 'M' },
      { id: 'm2', ruoliAmmessi: ['C'], x: 60, y: 46, etichetta: 'C' },
      { id: 'm3', ruoliAmmessi: ['E', 'W'], x: 20, y: 60, etichetta: 'E/W' },
      { id: 'm4', ruoliAmmessi: ['E', 'W'], x: 80, y: 60, etichetta: 'E/W' },
      { id: 't1', ruoliAmmessi: ['T', 'A'], x: 50, y: 70, etichetta: 'T/A' },
      { id: 'a1', ruoliAmmessi: ['A', 'Pc'], x: 50, y: 84, etichetta: 'A/PC' },
    ],
  },

  {
    id: '4-2-3-1',
    nome: '4-2-3-1',
    slot: [
      { id: 'p', ruoliAmmessi: ['Por'], x: 50, y: 8, etichetta: 'P' },
      { id: 'd1', ruoliAmmessi: ['Dd'], x: 12, y: 25, etichetta: 'DD' },
      { id: 'd2', ruoliAmmessi: ['Dc'], x: 38, y: 25, etichetta: 'DC' },
      { id: 'd3', ruoliAmmessi: ['Dc'], x: 62, y: 25, etichetta: 'DC' },
      { id: 'd4', ruoliAmmessi: ['Ds'], x: 88, y: 25, etichetta: 'DS' },
      { id: 'm1', ruoliAmmessi: ['M'], x: 36, y: 45, etichetta: 'M' },
      { id: 'm2', ruoliAmmessi: ['M', 'C'], x: 64, y: 45, etichetta: 'M/C' },
      { id: 't1', ruoliAmmessi: ['W', 'T'], x: 16, y: 66, etichetta: 'W/T' },
      { id: 't2', ruoliAmmessi: ['T'], x: 50, y: 66, etichetta: 'T' },
      { id: 't3', ruoliAmmessi: ['W', 'A'], x: 84, y: 66, etichetta: 'W/A' },
      { id: 'a1', ruoliAmmessi: ['A', 'Pc'], x: 50, y: 82, etichetta: 'A/PC' },
    ],
  },
]

export const MODULO_DEFAULT = '3-5-2'

export const getModulo = (id: string): Modulo =>
  MODULI.find((m) => m.id === id) ?? MODULI.find((m) => m.id === MODULO_DEFAULT)!

/** Linea di gioco di uno slot, dedotta dal prefisso dell'id (p/d/m/t/a). */
export type Linea = 'p' | 'd' | 'm' | 't' | 'a'

export const lineaDiSlot = (slotId: string): Linea => slotId[0] as Linea
