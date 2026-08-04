import { describe, expect, it } from 'vitest'
import {
  CONFIG_DEFAULT,
  PIANO_DEFAULT,
  aggregati,
  budgetRuoli,
  livelloUtilizzo,
  normalizzaPiano,
  offertaMassima,
  ribilanciaPiano,
  statiRuolo,
  validaAcquisto,
} from './calcoli'
import { RUOLI } from './ruoli'
import type { ConfigLega, Giocatore, RuoloMantra } from './tipi'

const config: ConfigLega = { ...CONFIG_DEFAULT }
const piano = PIANO_DEFAULT.map((p) => ({ ...p }))

let seq = 0
const g = (
  ruoli: RuoloMantra[],
  prezzo: number,
  ruoloAddebito?: RuoloMantra,
  nome = `Giocatore ${++seq}`,
): Giocatore => ({
  id: `id-${seq}`,
  nome,
  ruoli,
  ruoloAddebito: ruoloAddebito ?? ruoli[0],
  prezzo,
  timestamp: seq,
})

const nPortieri = (n: number, prezzo = 1) =>
  Array.from({ length: n }, () => g(['Por'], prezzo))
const nMovimento = (n: number, prezzo = 1) => Array.from({ length: n }, () => g(['C'], prezzo))

describe('§12.1 stato iniziale', () => {
  const a = aggregati([], config)
  it('600 crediti residui, 23 slot minimi mancanti', () => {
    expect(a.creditiResidui).toBe(600)
    expect(a.slotMinimiMancanti).toBe(23)
    expect(a.portieriMancanti).toBe(2)
    expect(a.movimentoMancanti).toBe(21)
  })
  it('offerta max 578 su entrambe le categorie', () => {
    expect(offertaMassima(a, 'movimento')).toBe(578)
    expect(offertaMassima(a, 'portiere')).toBe(578)
  })
  it('prezzo medio sostenibile = 600/23', () => {
    expect(a.prezzoMedioSostenibile).toBeCloseTo(600 / 23, 6)
  })
})

describe('§12.2 primo acquisto: un portiere da 30', () => {
  const rosa = [g(['Por'], 30)]
  const a = aggregati(rosa, config)
  it('aggregati globali', () => {
    expect(a.creditiResidui).toBe(570)
    expect(a.slotMinimiMancanti).toBe(22)
    expect(a.portieriMancanti).toBe(1)
    expect(offertaMassima(a, 'movimento')).toBe(549)
    expect(offertaMassima(a, 'portiere')).toBe(549)
  })
  it('budget di ruolo Por', () => {
    const st = statiRuolo(rosa, piano, config)
    expect(st.Por.budget).toBe(42)
    expect(st.Por.speso).toBe(30)
    expect(st.Por.residuo).toBe(12)
  })
})

describe('§12.3 rosa sbilanciata (test critico)', () => {
  const rosa = nPortieri(4, 20) // 4 portieri, 80 crediti
  const a = aggregati(rosa, config)
  it('slotMinimiMancanti è 21, non 19', () => {
    expect(a.creditiResidui).toBe(520)
    expect(a.slotMinimiMancanti).toBe(21)
    expect(config.rosaMin - a.nGiocatori).toBe(19) // la formula sbagliata
  })
  it('offerta max su un movimento è 500, non 502', () => {
    expect(offertaMassima(a, 'movimento')).toBe(500)
  })
  it('un quinto portiere è bloccato', () => {
    expect(offertaMassima(a, 'portiere')).toBe(0)
    const v = validaAcquisto(
      { nome: 'Quinto', ruoli: ['Por'], ruoloAddebito: 'Por', prezzo: 1 },
      rosa,
      piano,
      config,
    )
    expect(v.valido).toBe(false)
    expect(v.errori.join(' ')).toContain('4 portieri')
  })
})

describe('§12.4 multiruolo: addebito su un solo ruolo', () => {
  const rosa = [g(['Ds', 'E'], 25, 'E')]
  const st = statiRuolo(rosa, piano, config)
  it('spende solo sul ruolo di addebito', () => {
    expect(st.E.speso).toBe(25)
    expect(st.Ds.speso).toBe(0)
    expect(st.E.slotPresi).toBe(1)
    expect(st.Ds.slotPresi).toBe(0)
  })
  it('conserva entrambi i ruoli sul giocatore', () => {
    expect(rosa[0].ruoli).toEqual(['Ds', 'E'])
  })
})

describe('§12.5 sforamento di budget', () => {
  const rosa = [g(['Por'], 40), g(['Por'], 15)]
  const st = statiRuolo(rosa, piano, config)
  it('residuo negativo, ruolo sforato', () => {
    expect(st.Por.budget).toBe(42)
    expect(st.Por.speso).toBe(55)
    expect(st.Por.residuo).toBe(-13)
    expect(st.Por.sforato).toBe(true)
    expect(livelloUtilizzo(st.Por.utilizzo)).toBe('sforato')
  })
  it("non blocca l'acquisto, avvisa soltanto", () => {
    const v = validaAcquisto(
      { nome: 'Terzo', ruoli: ['Por'], ruoloAddebito: 'Por', prezzo: 10 },
      rosa,
      piano,
      config,
    )
    expect(v.valido).toBe(true)
    expect(v.avvisi.join(' ')).toContain('Sfori il budget')
  })
})

describe('§12.6 blocco della puntata', () => {
  // 2 portieri + 20 di movimento, 560 crediti spesi → 40 residui
  const rosa = [...nPortieri(2, 10), ...nMovimento(20, 27)]
  const a = aggregati(rosa, config)
  it('offerta max = crediti residui quando manca 1 solo slot', () => {
    expect(a.creditiResidui).toBe(40)
    expect(a.slotMinimiMancanti).toBe(1)
    expect(offertaMassima(a, 'movimento')).toBe(40)
  })
  it('un acquisto a 41 è bloccato, a 40 passa', () => {
    const base = { nome: 'Tale', ruoli: ['C'] as RuoloMantra[], ruoloAddebito: 'C' as RuoloMantra }
    expect(validaAcquisto({ ...base, prezzo: 41 }, rosa, piano, config).valido).toBe(false)
    expect(validaAcquisto({ ...base, prezzo: 40 }, rosa, piano, config).valido).toBe(true)
  })
})

describe('§12.7 tetto dei giocatori di movimento', () => {
  const rosa = [...nMovimento(30, 5), ...nPortieri(1, 5)]
  const a = aggregati(rosa, config)
  it('nessun altro giocatore di movimento', () => {
    expect(a.slotMovimentoLiberi).toBe(0)
    expect(offertaMassima(a, 'movimento')).toBe(0)
  })
  it('un portiere resta acquistabile', () => {
    expect(a.slotPortieriLiberi).toBe(3)
    expect(offertaMassima(a, 'portiere')).toBeGreaterThan(0)
    const v = validaAcquisto(
      { nome: 'Secondo portiere', ruoli: ['Por'], ruoloAddebito: 'Por', prezzo: 5 },
      rosa,
      piano,
      config,
    )
    expect(v.valido).toBe(true)
  })
})

describe('§12.8 rosa piena', () => {
  const rosa = [...nPortieri(4, 5), ...nMovimento(30, 5)]
  const a = aggregati(rosa, config)
  it('nessuno slot disponibile, offerta max 0', () => {
    expect(a.nGiocatori).toBe(34)
    expect(a.slotDisponibili).toBe(0)
    expect(offertaMassima(a, 'movimento')).toBe(0)
    expect(offertaMassima(a, 'portiere')).toBe(0)
  })
  it('il form è bloccato', () => {
    const v = validaAcquisto(
      { nome: 'Uno di troppo', ruoli: ['C'], ruoloAddebito: 'C', prezzo: 1 },
      rosa,
      piano,
      config,
    )
    expect(v.valido).toBe(false)
    expect(v.errori.join(' ')).toContain('Rosa completa')
  })
})

describe('§12.9 somma dei budget di ruolo', () => {
  const somma = (p: typeof piano, c: ConfigLega) => {
    const b = budgetRuoli(p, c)
    return RUOLI.reduce((s, r) => s + b[r], 0)
  }
  it('con il piano di default', () => {
    expect(somma(piano, config)).toBe(600)
  })
  it('con percentuali che generano arrotondamenti scomodi', () => {
    const strano = RUOLI.map((r, i) => ({
      ruolo: r,
      percentuale: i === 0 ? 100 - 11 * 8 : 8,
      slotObiettivo: 2,
    }))
    expect(strano.reduce((s, p) => s + p.percentuale, 0)).toBe(100)
    expect(somma(strano, config)).toBe(600)
    expect(somma(strano, { ...config, creditiTotali: 777 })).toBe(777)
    expect(somma(strano, { ...config, creditiTotali: 1000 })).toBe(1000)
  })
  it('con percentuali frazionarie normalizzate', () => {
    const casuale = RUOLI.map((r) => ({ ruolo: r, percentuale: 100 / 12, slotObiettivo: 2 }))
    expect(somma(normalizzaPiano(casuale), config)).toBe(600)
    expect(normalizzaPiano(casuale).reduce((s, p) => s + p.percentuale, 0)).toBe(100)
  })
})

describe('§12.10 eliminazione di un giocatore', () => {
  it('gli aggregati tornano al valore precedente', () => {
    const prima = [g(['Por'], 30), g(['C'], 12)]
    const aPrima = aggregati(prima, config)
    const stPrima = statiRuolo(prima, piano, config)

    const conNuovo = [...prima, g(['W'], 25, 'W')]
    const dopo = conNuovo.filter((x) => x.ruoloAddebito !== 'W')
    const aDopo = aggregati(dopo, config)
    const stDopo = statiRuolo(dopo, piano, config)

    expect(aDopo).toEqual(aPrima)
    expect(stDopo.W.speso).toBe(stPrima.W.speso)
    expect(stDopo.W.slotPresi).toBe(stPrima.W.slotPresi)
  })
})

describe('esempi numerici §6.2', () => {
  it('2 Por + 21 Mov (minimi raggiunti), 15 crediti → 15', () => {
    const rosa = [...nPortieri(2, 100), ...nMovimento(21, 373 / 21)]
    // costruisco i crediti in modo esatto: 585 spesi
    const rosaEsatta = [...nPortieri(2, 100), ...nMovimento(20, 19), g(['C'], 5)]
    const a = aggregati(rosaEsatta, config)
    expect(rosa.length).toBe(23)
    expect(a.creditiResidui).toBe(15)
    expect(a.slotMinimiMancanti).toBe(0)
    expect(offertaMassima(a, 'movimento')).toBe(15)
    expect(a.prezzoMedioSostenibile).toBeNull()
  })
})

describe('§6.5 ribilanciamento', () => {
  it('azzera i ruoli chiusi e ridistribuisce sui ruoli aperti', () => {
    // Por completato (3 slot obiettivo, 3 presi), il resto vuoto.
    const rosa = [g(['Por'], 20), g(['Por'], 15), g(['Por'], 10)]
    const nuovo = ribilanciaPiano(rosa, piano, config)
    const budget = budgetRuoli(nuovo, config)
    expect(nuovo.reduce((s, p) => s + p.percentuale, 0)).toBe(100)
    // Il budget dei portieri scende a quanto già speso (45), a meno
    // dell'arrotondamento percentuale.
    expect(budget.Por).toBeLessThan(60)
    expect(RUOLI.reduce((s, r) => s + budget[r], 0)).toBe(600)
  })

  it('non produce NaN quando non ci sono ruoli aperti', () => {
    const pianoChiuso = RUOLI.map((r) => ({ ruolo: r, percentuale: 100 / 12, slotObiettivo: 0 }))
    const nuovo = ribilanciaPiano([g(['C'], 10)], pianoChiuso, config)
    for (const p of nuovo) expect(Number.isFinite(p.percentuale)).toBe(true)
  })
})

describe('protezioni contro NaN e stati incoerenti', () => {
  it('utilizzo con budget 0 non è NaN', () => {
    const pianoZero = RUOLI.map((r) => ({
      ruolo: r,
      percentuale: r === 'C' ? 100 : 0,
      slotObiettivo: 1,
    }))
    const st = statiRuolo([g(['W'], 10, 'W')], pianoZero, config)
    expect(st.W.budget).toBe(0)
    expect(st.W.utilizzo).toBe(0)
    expect(Number.isFinite(st.W.utilizzo)).toBe(true)
  })

  it('crediti residui negativi non rompono i calcoli', () => {
    const rosa = [g(['C'], 700)]
    const a = aggregati(rosa, config)
    expect(a.creditiResidui).toBe(-100)
    expect(offertaMassima(a, 'movimento')).toBe(0)
  })
})
