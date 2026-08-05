import { describe, expect, it } from 'vitest'
import { MODULI, getModulo } from './moduli'
import { classificaModuli, compatibile, copertura, riposiziona } from './matching'
import { REPARTO_DI } from './ruoli'
import type { Giocatore, RuoloMantra } from './tipi'

let seq = 0
const g = (nome: string, ruoli: RuoloMantra[], prezzo = 10): Giocatore => ({
  id: `${nome}-${++seq}`,
  nome,
  ruoli,
  repartoAddebito: REPARTO_DI[ruoli[0]],
  prezzo,
  timestamp: seq,
})

describe('§12.13 integrità degli 11 moduli', () => {
  it('sono 11', () => {
    expect(MODULI).toHaveLength(11)
  })
  for (const m of MODULI) {
    it(`${m.id}: 11 slot, 1 solo Por, id univoci`, () => {
      expect(m.slot).toHaveLength(11)
      const portieri = m.slot.filter((s) => s.ruoliAmmessi.includes('Por'))
      expect(portieri).toHaveLength(1)
      expect(portieri[0].ruoliAmmessi).toEqual(['Por'])
      const ids = new Set(m.slot.map((s) => s.id))
      expect(ids.size).toBe(11)
      for (const s of m.slot) {
        expect(s.ruoliAmmessi.length).toBeGreaterThan(0)
        expect(s.x).toBeGreaterThanOrEqual(0)
        expect(s.x).toBeLessThanOrEqual(100)
        expect(s.y).toBeGreaterThanOrEqual(0)
        expect(s.y).toBeLessThanOrEqual(100)
      }
    })
  }
  it('gli id dei moduli sono univoci', () => {
    expect(new Set(MODULI.map((m) => m.id)).size).toBe(11)
  })
})

describe('§12.14 compatibilità giocatore ↔ slot', () => {
  const modulo = getModulo('4-3-3')
  const slotE = getModulo('4-4-2').slot.find((s) => s.etichetta === 'E')!
  const slotDd = modulo.slot.find((s) => s.etichetta === 'DD')!
  const slotDs = modulo.slot.find((s) => s.etichetta === 'DS')!
  const slotDcB = getModulo('3-5-2').slot.find((s) => s.etichetta === 'DC/B')!

  it('un Ds;E copre uno slot E e uno slot Ds, non uno slot Dd', () => {
    const p = g('Polivalente', ['Ds', 'E'])
    expect(compatibile(p, slotE)).toBe(true)
    expect(compatibile(p, slotDs)).toBe(true)
    expect(compatibile(p, slotDd)).toBe(false)
  })

  it("uno slot Dc/B accetta l'unione dei ruoli: sia un Dc sia un B", () => {
    expect(compatibile(g('Centrale', ['Dc']), slotDcB)).toBe(true)
    expect(compatibile(g('Braccetto', ['B']), slotDcB)).toBe(true)
    expect(compatibile(g('Ala', ['W']), slotDcB)).toBe(false)
  })

  it('la compatibilità usa tutti i ruoli, non il reparto di addebito', () => {
    // Addebitato al Centrocampo, ma in campo vale la polivalenza reale.
    const p: Giocatore = { ...g('Addebitato', ['Ds', 'E']), repartoAddebito: 'Centrocampo' }
    expect(compatibile(p, slotDs)).toBe(true)
  })
})

describe('§12.15 copertura ottimale, non avida (test critico)', () => {
  const modulo = getModulo('3-5-2')
  it('A puro + Pc puro + A;Pc coprono entrambi gli slot A/PC', () => {
    // Ordine scelto apposta perché un greedy parta dal jolly.
    const rosa = [g('Jolly', ['A', 'Pc'], 100), g('Attaccante', ['A'], 50), g('Punta', ['Pc'], 40)]
    const c = copertura(rosa, modulo)
    const slotAttacco = modulo.slot.filter((s) => s.etichetta === 'A/PC')
    const coperti = slotAttacco.filter((s) => c.assegnazione[s.id] !== null)
    expect(coperti).toHaveLength(2)
    expect(c.slotCoperti).toBe(2)
  })

  it('caso a catena: il matching riorganizza le assegnazioni', () => {
    const modulo433 = getModulo('4-3-3')
    // Un solo Dd, uno slot DD: un greedy potrebbe mettere il jolly in DC.
    const rosa = [
      g('JollyDif', ['Dd', 'Dc'], 90),
      g('Centrale1', ['Dc'], 50),
      g('Centrale2', ['Dc'], 45),
    ]
    const c = copertura(rosa, modulo433)
    expect(c.slotCoperti).toBe(3)
    const dd = modulo433.slot.find((s) => s.etichetta === 'DD')!
    expect(c.assegnazione[dd.id]).not.toBeNull()
  })

  it('rosa vuota → 0 slot coperti, 11 scoperti', () => {
    const c = copertura([], modulo)
    expect(c.slotCoperti).toBe(0)
    expect(c.slotScoperti).toHaveLength(11)
  })

  it('nessun giocatore occupa due slot', () => {
    const rosa = [g('Uno', ['A', 'Pc'], 100)]
    const c = copertura(rosa, modulo)
    const assegnati = Object.values(c.assegnazione).filter(Boolean)
    expect(assegnati).toHaveLength(1)
    expect(c.slotCoperti).toBe(1)
  })
})

describe('classifica dei moduli', () => {
  it('restituisce tutti gli 11 moduli in ordine decrescente', () => {
    const rosa = [
      g('Portiere', ['Por']),
      g('Dif1', ['Dc']),
      g('Dif2', ['Dc']),
      g('Dif3', ['B']),
      g('Punta', ['Pc']),
    ]
    const classifica = classificaModuli(rosa)
    expect(classifica).toHaveLength(11)
    for (let i = 1; i < classifica.length; i++) {
      expect(classifica[i - 1].slotCoperti).toBeGreaterThanOrEqual(classifica[i].slotCoperti)
    }
    // Con 3 centrali e un braccetto i moduli a 3 dietro coprono più slot.
    expect(classifica[0].slotCoperti).toBeGreaterThanOrEqual(5)
  })
})

describe('§12.23 cambio di modulo', () => {
  it('un Dd schierato in 4-3-3 finisce in panchina passando a 3-5-2', () => {
    const por = g('Portiere', ['Por'])
    const dd = g('Cambiaso', ['Dd'])
    const dc1 = g('Bastoni', ['Dc'])
    const dc2 = g('Bremer', ['Dc'])
    const rosa = [por, dd, dc1, dc2]

    const m433 = getModulo('4-3-3')
    const schieramento433 = copertura(rosa, m433).assegnazione
    expect(Object.values(schieramento433).filter(Boolean)).toHaveLength(4)

    const r = riposiziona(rosa, '3-5-2', '4-3-3', schieramento433)
    expect(r.inPanchina.map((x) => x.nome)).toEqual(['Cambiaso'])

    // Portiere e centrali restano in campo.
    const rimasti = Object.values(r.schieramento).filter(Boolean)
    expect(rimasti).toHaveLength(3)
    expect(rimasti).toContain(por.id)
    expect(rimasti).toContain(dc1.id)
    expect(rimasti).toContain(dc2.id)
  })

  it('mantiene il massimo numero di giocatori compatibili', () => {
    const rosa = [
      g('Por', ['Por']),
      g('DcA', ['Dc']),
      g('DcB', ['Dc']),
      g('Bracc', ['Dc', 'B']),
      g('Mediano', ['M']),
      g('Centrale', ['C']),
      g('Est', ['E']),
    ]
    const da = copertura(rosa, getModulo('3-4-3')).assegnazione
    const r = riposiziona(rosa, '3-5-2', '3-4-3', da)
    const rimasti = Object.values(r.schieramento).filter(Boolean).length
    const attesi = copertura(rosa, getModulo('3-5-2')).slotCoperti
    expect(rimasti).toBe(attesi)
  })

  it('nessun giocatore compare due volte dopo il cambio', () => {
    const rosa = [
      g('Por', ['Por']),
      g('Poli1', ['Dc', 'B']),
      g('Poli2', ['Dc', 'B']),
      g('Poli3', ['Dc']),
    ]
    const da = copertura(rosa, getModulo('3-4-1-2')).assegnazione
    const r = riposiziona(rosa, '3-5-1-1', '3-4-1-2', da)
    const ids = Object.values(r.schieramento).filter(Boolean) as string[]
    expect(new Set(ids).size).toBe(ids.length)
  })
})
