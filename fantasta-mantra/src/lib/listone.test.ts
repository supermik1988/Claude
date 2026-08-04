import { describe, expect, it } from 'vitest'
import {
  cerca,
  listonePredefinito,
  normalizzaNome,
  parseRuoli,
  righeAVoci,
  trovaIntestazioni,
} from './listone'
import { RUOLI } from './ruoli'

const LISTONE = listonePredefinito()

describe('§12.16 listone predefinito', () => {
  it('contiene 494 calciatori con ruoli canonici', () => {
    expect(LISTONE.voci).toHaveLength(494)
    for (const v of LISTONE.voci) {
      expect(v.ruoli.length).toBeGreaterThan(0)
      for (const r of v.ruoli) expect(RUOLI).toContain(r)
    }
  })

  it('digitando "svil" compare Svilar (Roma, Por, qt. 18)', () => {
    const risultati = cerca(LISTONE.voci, 'svil')
    expect(risultati[0].nome).toBe('Svilar')
    expect(risultati[0].squadra).toBe('Roma')
    expect(risultati[0].ruoli).toEqual(['Por'])
    expect(risultati[0].quotaMantra).toBe(18)
  })

  it('non ha id duplicati', () => {
    const ids = LISTONE.voci.map((v) => v.id).filter((v): v is number => v !== undefined)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('contiene 60 portieri e 11 braccetti', () => {
    expect(LISTONE.voci.filter((v) => v.ruoli.includes('Por'))).toHaveLength(60)
    expect(LISTONE.voci.filter((v) => v.ruoli.includes('B'))).toHaveLength(11)
  })
})

describe('§12.17 valori Mantra, non Classic', () => {
  it('Dimarco ha la quotazione Mantra 30', () => {
    const dimarco = LISTONE.voci.find((v) => v.nome === 'Dimarco')!
    expect(dimarco.quotaMantra).toBe(30)
    expect(dimarco.ruoli).toEqual(['E', 'W'])
  })
})

describe('§12.20 ricerca insensibile ad accenti e punti', () => {
  it('"dodo" trova Dodò', () => {
    expect(cerca(LISTONE.voci, 'dodo').map((v) => v.nome)).toContain('Dodò')
  })
  it('"martinez" trova sia Martinez L. sia Martinez Jo.', () => {
    const nomi = cerca(LISTONE.voci, 'martinez').map((v) => v.nome)
    expect(nomi).toContain('Martinez L.')
    expect(nomi).toContain('Martinez Jo.')
  })
  it('"martinez l" trova Martinez L. (il punto è ignorato)', () => {
    expect(cerca(LISTONE.voci, 'martinez l').map((v) => v.nome)).toContain('Martinez L.')
  })
  it('meno di 2 caratteri non cerca', () => {
    expect(cerca(LISTONE.voci, 'a')).toHaveLength(0)
  })
  it('ordina prima i prefissi, poi per quotazione Mantra decrescente', () => {
    const r = cerca(LISTONE.voci, 'ma', 8)
    const prefissi = r.filter((v) => v.nomeNormalizzato.startsWith('ma'))
    expect(prefissi.length).toBe(r.length)
    for (let i = 1; i < prefissi.length; i++) {
      expect(prefissi[i - 1].quotaMantra ?? 0).toBeGreaterThanOrEqual(prefissi[i].quotaMantra ?? 0)
    }
  })
  it('normalizza allo stesso modo indice e query', () => {
    expect(normalizzaNome('Dodò')).toBe('dodo')
    expect(normalizzaNome('Martinez L.')).toBe('martinez l')
    expect(normalizzaNome('  Sanchez   A. ')).toBe('sanchez a')
  })
  it('al massimo 8 risultati', () => {
    expect(cerca(LISTONE.voci, 'a', 8).length).toBeLessThanOrEqual(8)
    expect(cerca(LISTONE.voci, 'an', 8).length).toBeLessThanOrEqual(8)
  })
})

describe('§12.19 parsing dei ruoli Mantra', () => {
  it('Dc;B → [Dc, B]', () => {
    expect(parseRuoli('Dc;B').ruoli).toEqual(['Dc', 'B'])
  })
  it('DS;E → [Ds, E] (capitalizzazione normalizzata)', () => {
    expect(parseRuoli('DS;E').ruoli).toEqual(['Ds', 'E'])
  })
  it('por → Por, PC → Pc', () => {
    expect(parseRuoli('por').ruoli).toEqual(['Por'])
    expect(parseRuoli('PC').ruoli).toEqual(['Pc'])
  })
  it('un codice ignoto viene segnalato ma non fa fallire la riga', () => {
    const r = parseRuoli('Dc;XX')
    expect(r.ruoli).toEqual(['Dc'])
    expect(r.ignoti).toEqual(['XX'])
  })
  it('spazi e separatori ridondanti', () => {
    expect(parseRuoli(' M ; C ').ruoli).toEqual(['M', 'C'])
    expect(parseRuoli('').ruoli).toEqual([])
  })
})

/* ---- File di esempio con riga editoriale sopra le intestazioni (§12.18) ---- */

const INTESTAZIONI = [
  'Id',
  'R',
  'RM',
  'Nome',
  'Squadra',
  'Qt.A',
  'Qt.I',
  'Diff.',
  'Qt.A M',
  'Qt.I M',
  'Diff.M',
  'FVM',
  'FVM M',
]

const FILE_UFFICIALE: unknown[][] = [
  ['Quotazioni Fantacalcio Stagione 2026 27', null, null, null],
  INTESTAZIONI,
  [5841, 'P', 'Por', 'Svilar', 'Roma', 20, 20, 0, 18, 18, 0, 70, 65],
  [254, 'D', 'E;W', 'Dimarco', 'Inter', 32, 32, 0, 30, 30, 0, 260, 255],
  [999, 'D', 'Dc;B', 'Braccetto', 'Como', 10, 10, 0, 9, 9, 0, 20, 18],
]

describe('§12.18 import difensivo', () => {
  it('salta la riga editoriale e trova le intestazioni', () => {
    const testa = trovaIntestazioni(FILE_UFFICIALE)!
    expect(testa.indice).toBe(1)
    expect(testa.colonne.nome).toBe(3)
    expect(testa.colonne.ruoli).toBe(2)
  })

  it('mappa le colonne Mantra e non quelle Classic', () => {
    const esito = righeAVoci(FILE_UFFICIALE, 'test.xlsx')
    expect(esito.ok).toBe(true)
    expect(esito.voci).toHaveLength(3)
    const dimarco = esito.voci.find((v) => v.nome === 'Dimarco')!
    expect(dimarco.quotaMantra).toBe(30) // Mantra, non 32
    expect(dimarco.fvmMantra).toBe(255) // FVM M, non 260
    expect(dimarco.ruoli).toEqual(['E', 'W'])
  })

  it("continua a funzionare cambiando l'ordine delle colonne", () => {
    const permutazione = [3, 2, 4, 8, 12, 0] // Nome, RM, Squadra, Qt.A M, FVM M, Id
    const righe = FILE_UFFICIALE.map((r, i) =>
      i === 0 ? r : permutazione.map((idx) => r[idx]),
    )
    const esito = righeAVoci(righe, 'permutato.xlsx')
    expect(esito.ok).toBe(true)
    const dimarco = esito.voci.find((v) => v.nome === 'Dimarco')!
    expect(dimarco.quotaMantra).toBe(30)
    expect(dimarco.squadra).toBe('Inter')
    expect(dimarco.id).toBe(254)
  })

  it('senza le colonne obbligatorie fallisce mostrando le intestazioni lette', () => {
    const righe: unknown[][] = [
      ['Titolo'],
      ['Id', 'Squadra', 'Prezzo'],
      [1, 'Roma', 10],
    ]
    const esito = righeAVoci(righe, 'rotto.csv')
    expect(esito.ok).toBe(false)
    expect(esito.errore).toContain('intestazione')
    expect(esito.intestazioniLette).toEqual(['Titolo'])
  })

  it('scarta le righe senza nome o senza ruoli e le segnala', () => {
    const righe: unknown[][] = [
      INTESTAZIONI,
      [1, 'P', 'Por', '', 'Roma', 1, 1, 0, 1, 1, 0, 1, 1],
      [2, 'D', 'ZZ', 'Ignoto', 'Como', 1, 1, 0, 1, 1, 0, 1, 1],
      [3, 'D', 'Dc;ZZ', 'Misto', 'Como', 1, 1, 0, 5, 5, 0, 1, 1],
    ]
    const esito = righeAVoci(righe, 'sporco.csv')
    expect(esito.voci.map((v) => v.nome)).toEqual(['Misto'])
    expect(esito.scartate).toHaveLength(2)
    expect(esito.scartate[0].motivo).toContain('nome')
    expect(esito.scartate[1].motivo).toContain('ruolo')
    // Il codice ignoto è segnalato anche per la riga importata.
    expect(esito.ruoliIgnoti.map((r) => r.codice)).toContain('ZZ')
  })

  it('calcola nomeNormalizzato sulle voci importate', () => {
    const righe: unknown[][] = [INTESTAZIONI, [1, 'D', 'Dd;E', 'Dodò', 'Fiorentina', 1, 1, 0, 10, 10, 0, 1, 30]]
    const esito = righeAVoci(righe, 'x.csv')
    expect(esito.voci[0].nomeNormalizzato).toBe('dodo')
    expect(cerca(esito.voci, 'dodo')).toHaveLength(1)
  })
})
