import { describe, expect, it } from 'vitest'
import { CONFIG_DEFAULT, sommaPiano, statiReparto } from './calcoli'
import { creaBackup, leggiBackup, leggiStato } from './storage'

/** Stato salvato dalla versione precedente: piano sui 12 ruoli, addebito per ruolo. */
const STATO_VECCHIO = {
  config: { ...CONFIG_DEFAULT },
  piano: [
    { ruolo: 'Por', percentuale: 7, slotObiettivo: 3 },
    { ruolo: 'Dd', percentuale: 6, slotObiettivo: 2 },
    { ruolo: 'Ds', percentuale: 6, slotObiettivo: 2 },
    { ruolo: 'Dc', percentuale: 9, slotObiettivo: 3 },
    { ruolo: 'B', percentuale: 3, slotObiettivo: 1 },
    { ruolo: 'E', percentuale: 7, slotObiettivo: 2 },
    { ruolo: 'M', percentuale: 6, slotObiettivo: 2 },
    { ruolo: 'C', percentuale: 9, slotObiettivo: 3 },
    { ruolo: 'W', percentuale: 12, slotObiettivo: 3 },
    { ruolo: 'T', percentuale: 10, slotObiettivo: 1 },
    { ruolo: 'A', percentuale: 13, slotObiettivo: 2 },
    { ruolo: 'Pc', percentuale: 12, slotObiettivo: 2 },
  ],
  rosa: [
    {
      id: 'a',
      nome: 'Svilar',
      ruoli: ['Por'],
      ruoloAddebito: 'Por',
      prezzo: 24,
      timestamp: 1,
    },
    {
      id: 'b',
      nome: 'Dimarco',
      ruoli: ['E', 'W'],
      ruoloAddebito: 'W', // vecchio addebito su Trequarti → oggi Attacco
      prezzo: 30,
      timestamp: 2,
    },
    {
      id: 'c',
      nome: 'Barella',
      ruoli: ['C'],
      ruoloAddebito: 'C',
      prezzo: 28,
      timestamp: 3,
    },
  ],
  astaAvviata: true,
  moduloAttivo: '3-5-2',
  schieramento: { p: 'a', m2: 'c' },
}

describe('migrazione dal piano per ruolo a quello per reparto', () => {
  const stato = leggiStato(STATO_VECCHIO)

  it('il piano diventa di 4 reparti e somma ai crediti totali', () => {
    expect(stato.piano).toHaveLength(4)
    expect(stato.piano.map((p) => p.reparto)).toEqual([
      'Porta',
      'Difesa',
      'Centrocampo',
      'Attacco',
    ])
    expect(sommaPiano(stato.piano)).toBe(600)
  })

  it('accorpa le vecchie percentuali nei crediti del reparto', () => {
    const perReparto = Object.fromEntries(stato.piano.map((p) => [p.reparto, p.crediti]))
    // Por 7% = 42; Dd+Ds+Dc+B = 24% = 144; E+M+C = 22% = 132; W+T+A+Pc = 47% = 282
    expect(perReparto).toEqual({ Porta: 42, Difesa: 144, Centrocampo: 132, Attacco: 282 })
  })

  it('converte il ruolo di addebito nel reparto corrispondente', () => {
    const perNome = Object.fromEntries(stato.rosa.map((g) => [g.nome, g]))
    expect(perNome.Svilar.repartoAddebito).toBe('Porta')
    expect(perNome.Dimarco.repartoAddebito).toBe('Attacco')
    expect(perNome.Barella.repartoAddebito).toBe('Centrocampo')
  })

  it('la spesa finisce sui reparti giusti', () => {
    const st = statiReparto(stato.rosa, stato.piano, stato.config)
    expect(st.Porta.speso).toBe(24)
    expect(st.Attacco.speso).toBe(30)
    expect(st.Centrocampo.speso).toBe(28)
    expect(st.Difesa.speso).toBe(0)
  })

  it('conserva rosa, ruoli, prezzi e schieramento', () => {
    expect(stato.rosa).toHaveLength(3)
    expect(stato.rosa.find((g) => g.nome === 'Dimarco')!.ruoli).toEqual(['E', 'W'])
    expect(stato.moduloAttivo).toBe('3-5-2')
    expect(stato.schieramento).toEqual({ p: 'a', m2: 'c' })
  })
})

describe('lettura difensiva dello stato', () => {
  it('uno stato vuoto produce i valori di default', () => {
    const s = leggiStato({})
    expect(s.rosa).toEqual([])
    expect(sommaPiano(s.piano)).toBe(600)
    expect(s.config).toEqual(CONFIG_DEFAULT)
  })

  it('scarta i giocatori senza nome o senza ruoli validi', () => {
    const s = leggiStato({
      rosa: [
        { id: '1', nome: '', ruoli: ['C'], prezzo: 5 },
        { id: '2', nome: 'Ignoto', ruoli: ['ZZ'], prezzo: 5 },
        { id: '3', nome: 'Buono', ruoli: ['C'], prezzo: 5 },
      ],
    })
    expect(s.rosa.map((g) => g.nome)).toEqual(['Buono'])
  })

  it('un reparto di addebito assurdo ricade sul primo ruolo', () => {
    const s = leggiStato({
      rosa: [{ id: '1', nome: 'Tale', ruoli: ['Dc'], repartoAddebito: 'Marte', prezzo: 5 }],
    })
    expect(s.rosa[0].repartoAddebito).toBe('Difesa')
  })

  it('lo schieramento perde i riferimenti a giocatori inesistenti', () => {
    const s = leggiStato({
      rosa: [{ id: 'x', nome: 'Tale', ruoli: ['Dc'], prezzo: 5 }],
      schieramento: { d1: 'x', d2: 'fantasma' },
    })
    expect(s.schieramento).toEqual({ d1: 'x', d2: null })
  })

  it('un piano con crediti che non tornano viene corretto', () => {
    const s = leggiStato({
      piano: [
        { reparto: 'Porta', crediti: 10 },
        { reparto: 'Difesa', crediti: 10 },
        { reparto: 'Centrocampo', crediti: 10 },
        { reparto: 'Attacco', crediti: 10 },
      ],
    })
    expect(sommaPiano(s.piano)).toBe(600)
  })
})

describe('backup', () => {
  it('esporta e reimporta lo stato senza perdite', () => {
    const stato = leggiStato(STATO_VECCHIO)
    const backup = creaBackup(stato)
    const riletto = leggiBackup(JSON.stringify(backup))
    expect(riletto.ok).toBe(true)
    expect(riletto.stato).toEqual(stato)
    expect(riletto.listone).toBeUndefined()
  })

  it('rifiuta un file che non è un backup dell\'app', () => {
    expect(leggiBackup('{"foo":1}').ok).toBe(false)
    expect(leggiBackup('non json').ok).toBe(false)
    expect(leggiBackup('non json').errore).toContain('JSON')
  })
})
