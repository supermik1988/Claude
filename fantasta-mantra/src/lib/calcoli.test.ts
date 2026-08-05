import { describe, expect, it } from 'vitest'
import {
  CONFIG_DEFAULT,
  adattaPiano,
  aggregati,
  correggiSomma,
  livelloUtilizzo,
  normalizzaPiano,
  offertaMassima,
  pareggiaPiano,
  pianoDefault,
  repartiSelezionabili,
  ribilanciaPiano,
  riequilibraDopoAcquisto,
  sommaPiano,
  statiReparto,
  validaAcquisto,
} from './calcoli'
import { REPARTI, REPARTO_DI } from './ruoli'
import type { ConfigLega, Giocatore, PianoReparto, Reparto, RuoloMantra } from './tipi'

const config: ConfigLega = { ...CONFIG_DEFAULT }
const piano = pianoDefault(config)

let seq = 0
const g = (
  ruoli: RuoloMantra[],
  prezzo: number,
  repartoAddebito?: Reparto,
  nome = `Giocatore ${++seq}`,
): Giocatore => ({
  id: `id-${seq}`,
  nome,
  ruoli,
  repartoAddebito: repartoAddebito ?? REPARTO_DI[ruoli[0]],
  prezzo,
  timestamp: seq,
})

const nPortieri = (n: number, prezzo = 1) =>
  Array.from({ length: n }, () => g(['Por'], prezzo))
const nMovimento = (n: number, prezzo = 1) => Array.from({ length: n }, () => g(['C'], prezzo))

describe('piano di default per reparto', () => {
  it('somma esattamente ai crediti totali', () => {
    expect(sommaPiano(piano)).toBe(600)
    expect(piano).toHaveLength(4)
    expect(piano.map((p) => p.reparto)).toEqual(['Porta', 'Difesa', 'Centrocampo', 'Attacco'])
  })

  it('ripartizione di partenza: 42 / 144 / 132 / 282', () => {
    const perReparto = Object.fromEntries(piano.map((p) => [p.reparto, p.crediti]))
    expect(perReparto).toEqual({ Porta: 42, Difesa: 144, Centrocampo: 132, Attacco: 282 })
  })

  it('si adatta a un monte crediti diverso restando esatto', () => {
    for (const crediti of [500, 777, 1000, 250, 333]) {
      const p = pianoDefault({ ...config, creditiTotali: crediti })
      expect(sommaPiano(p)).toBe(crediti)
    }
  })
})

describe('stato iniziale', () => {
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

describe('primo acquisto: un portiere da 30', () => {
  const rosa = [g(['Por'], 30)]
  const a = aggregati(rosa, config)
  it('aggregati globali', () => {
    expect(a.creditiResidui).toBe(570)
    expect(a.slotMinimiMancanti).toBe(22)
    expect(a.portieriMancanti).toBe(1)
    expect(offertaMassima(a, 'movimento')).toBe(549)
    expect(offertaMassima(a, 'portiere')).toBe(549)
  })
  it('budget del reparto Porta', () => {
    const st = statiReparto(rosa, piano, config)
    expect(st.Porta.budget).toBe(42)
    expect(st.Porta.speso).toBe(30)
    expect(st.Porta.residuo).toBe(12)
    expect(st.Porta.giocatori).toBe(1)
  })
})

describe('rosa sbilanciata (test critico)', () => {
  const rosa = nPortieri(4, 20)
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
      { nome: 'Quinto', ruoli: ['Por'], repartoAddebito: 'Porta', prezzo: 1 },
      rosa,
      piano,
      config,
    )
    expect(v.valido).toBe(false)
    expect(v.errori.join(' ')).toContain('4 portieri')
  })
})

describe('addebito su un solo reparto', () => {
  it('un C;T addebitato ad Attacco non tocca il Centrocampo', () => {
    const rosa = [g(['C', 'T'], 40, 'Attacco')]
    const st = statiReparto(rosa, piano, config)
    expect(st.Attacco.speso).toBe(40)
    expect(st.Centrocampo.speso).toBe(0)
    expect(st.Attacco.giocatori).toBe(1)
    expect(st.Centrocampo.giocatori).toBe(0)
  })

  it("lo stesso giocatore addebitato al Centrocampo sposta l'intera spesa", () => {
    const rosa = [g(['C', 'T'], 40, 'Centrocampo')]
    const st = statiReparto(rosa, piano, config)
    expect(st.Centrocampo.speso).toBe(40)
    expect(st.Attacco.speso).toBe(0)
  })

  it('i ruoli restano entrambi sul giocatore', () => {
    const giocatore = g(['C', 'T'], 40, 'Attacco')
    expect(giocatore.ruoli).toEqual(['C', 'T'])
  })

  it('un Ds;E può essere addebitato a Difesa o Centrocampo', () => {
    expect(repartiSelezionabili(['Ds', 'E'])).toEqual(['Difesa', 'Centrocampo'])
  })

  it('un Dc;B tocca un solo reparto: nessuna scelta da fare', () => {
    expect(repartiSelezionabili(['Dc', 'B'])).toEqual(['Difesa'])
  })

  it('W e T stanno in Attacco, non in un reparto a parte', () => {
    expect(REPARTO_DI.W).toBe('Attacco')
    expect(REPARTO_DI.T).toBe('Attacco')
    expect(repartiSelezionabili(['W', 'A', 'Pc', 'T'])).toEqual(['Attacco'])
  })
})

describe('sforamento di budget', () => {
  const rosa = [g(['Por'], 40), g(['Por'], 15)]
  const st = statiReparto(rosa, piano, config)
  it('residuo negativo, reparto sforato', () => {
    expect(st.Porta.budget).toBe(42)
    expect(st.Porta.speso).toBe(55)
    expect(st.Porta.residuo).toBe(-13)
    expect(st.Porta.sforato).toBe(true)
    expect(livelloUtilizzo(st.Porta.utilizzo)).toBe('sforato')
  })
  it("non blocca l'acquisto, avvisa soltanto", () => {
    const v = validaAcquisto(
      { nome: 'Terzo', ruoli: ['Por'], repartoAddebito: 'Porta', prezzo: 10 },
      rosa,
      piano,
      config,
    )
    expect(v.valido).toBe(true)
    expect(v.avvisi.join(' ')).toContain('Sfori il budget')
  })
})

describe('blocco della puntata', () => {
  const rosa = [...nPortieri(2, 10), ...nMovimento(20, 27)]
  const a = aggregati(rosa, config)
  it('offerta max = crediti residui quando manca 1 solo slot', () => {
    expect(a.creditiResidui).toBe(40)
    expect(a.slotMinimiMancanti).toBe(1)
    expect(offertaMassima(a, 'movimento')).toBe(40)
  })
  it('un acquisto a 41 è bloccato, a 40 passa', () => {
    const base = {
      nome: 'Tale',
      ruoli: ['C'] as RuoloMantra[],
      repartoAddebito: 'Centrocampo' as Reparto,
    }
    expect(validaAcquisto({ ...base, prezzo: 41 }, rosa, piano, config).valido).toBe(false)
    expect(validaAcquisto({ ...base, prezzo: 40 }, rosa, piano, config).valido).toBe(true)
  })
})

describe('tetto dei giocatori di movimento', () => {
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
      { nome: 'Secondo portiere', ruoli: ['Por'], repartoAddebito: 'Porta', prezzo: 5 },
      rosa,
      piano,
      config,
    )
    expect(v.valido).toBe(true)
  })
})

describe('rosa piena', () => {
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
      { nome: 'Uno di troppo', ruoli: ['C'], repartoAddebito: 'Centrocampo', prezzo: 1 },
      rosa,
      piano,
      config,
    )
    expect(v.valido).toBe(false)
    expect(v.errori.join(' ')).toContain('Rosa completa')
  })
})

describe('somma del piano sempre esatta', () => {
  it('correggiSomma pareggia la differenza', () => {
    const storto: PianoReparto[] = [
      { reparto: 'Porta', crediti: 40 },
      { reparto: 'Difesa', crediti: 140 },
      { reparto: 'Centrocampo', crediti: 130 },
      { reparto: 'Attacco', crediti: 280 },
    ]
    const corretto = correggiSomma(storto, 600)
    expect(sommaPiano(corretto)).toBe(600)
    // La differenza va sul reparto più capiente.
    expect(corretto.find((p) => p.reparto === 'Attacco')!.crediti).toBe(290)
  })

  it('normalizzaPiano riscala in proporzione', () => {
    const doppio: PianoReparto[] = [
      { reparto: 'Porta', crediti: 84 },
      { reparto: 'Difesa', crediti: 288 },
      { reparto: 'Centrocampo', crediti: 264 },
      { reparto: 'Attacco', crediti: 564 },
    ]
    const n = normalizzaPiano(doppio, 600)
    expect(sommaPiano(n)).toBe(600)
    expect(n.find((p) => p.reparto === 'Porta')!.crediti).toBe(42)
  })

  it('un piano tutto a zero diventa una ripartizione uniforme', () => {
    const zero = REPARTI.map((reparto) => ({ reparto, crediti: 0 }))
    const n = normalizzaPiano(zero, 600)
    expect(sommaPiano(n)).toBe(600)
    for (const p of n) expect(p.crediti).toBeGreaterThan(0)
  })

  it('adattaPiano segue il cambio dei crediti totali', () => {
    for (const crediti of [500, 750, 1000, 123]) {
      expect(sommaPiano(adattaPiano(piano, crediti))).toBe(crediti)
    }
  })
})

describe('pareggio del piano col pavimento dello speso', () => {
  const spesoDa = (m: Partial<Record<Reparto, number>>) =>
    ({ Porta: 0, Difesa: 0, Centrocampo: 0, Attacco: 0, ...m }) as Record<Reparto, number>

  const perReparto = (p: PianoReparto[]) =>
    Object.fromEntries(p.map((x) => [x.reparto, x.crediti]))

  // Piano dell'esempio: 50 / 60 / 110 / 380
  const mio: PianoReparto[] = [
    { reparto: 'Porta', crediti: 50 },
    { reparto: 'Difesa', crediti: 60 },
    { reparto: 'Centrocampo', crediti: 110 },
    { reparto: 'Attacco', crediti: 380 },
  ]

  it("l'eccesso viene tolto dal reparto piu difensivo che puo darlo", () => {
    // Speso 60 in porta, alzo il budget porta a 60 -> 610, eccedo di 10.
    const bozza = mio.map((p) => (p.reparto === 'Porta' ? { ...p, crediti: 60 } : p))
    const e = pareggiaPiano(bozza, spesoDa({ Porta: 60 }), 600, { posticipati: ['Porta'] })
    expect(e.nonSistemati).toBe(0)
    expect(perReparto(e.piano)).toEqual({
      Porta: 60,
      Difesa: 50, // i 10 arrivano da qui
      Centrocampo: 110,
      Attacco: 380,
    })
    expect(e.movimenti).toEqual([{ reparto: 'Difesa', delta: -10 }])
  })

  it('un reparto che ha gia speso tutto viene saltato', () => {
    const bozza = mio.map((p) => (p.reparto === 'Porta' ? { ...p, crediti: 60 } : p))
    // In difesa ho gia speso i 60 di budget: non puo dare nulla.
    const e = pareggiaPiano(bozza, spesoDa({ Porta: 60, Difesa: 60 }), 600, { posticipati: ['Porta'] })
    expect(perReparto(e.piano)).toEqual({
      Porta: 60,
      Difesa: 60, // intoccabile
      Centrocampo: 100, // paga il centrocampo
      Attacco: 380,
    })
    expect(e.nonSistemati).toBe(0)
  })

  it('un reparto che puo dare solo in parte da quel che ha, poi si prosegue', () => {
    const bozza = mio.map((p) => (p.reparto === 'Porta' ? { ...p, crediti: 80 } : p))
    // Eccedo di 30; la difesa ha speso 45 sui 60, quindi puo darne solo 15.
    const e = pareggiaPiano(bozza, spesoDa({ Porta: 60, Difesa: 45 }), 600, { posticipati: ['Porta'] })
    expect(perReparto(e.piano)).toEqual({
      Porta: 80,
      Difesa: 45,
      Centrocampo: 95,
      Attacco: 380,
    })
    expect(e.movimenti).toEqual([
      { reparto: 'Difesa', delta: -15 },
      { reparto: 'Centrocampo', delta: -15 },
    ])
  })

  it('la cascata arriva fino in attacco quando serve', () => {
    const bozza = mio.map((p) => (p.reparto === 'Porta' ? { ...p, crediti: 150 } : p))
    const e = pareggiaPiano(
      bozza,
      spesoDa({ Porta: 60, Difesa: 60, Centrocampo: 110 }),
      600,
      { posticipati: ['Porta'] },
    )
    expect(perReparto(e.piano)).toEqual({
      Porta: 150,
      Difesa: 60,
      Centrocampo: 110,
      Attacco: 280, // gli unici 100 disponibili
    })
    expect(e.nonSistemati).toBe(0)
  })

  it('non tocca mai il reparto appena modificato, se puo evitarlo', () => {
    const bozza = mio.map((p) => (p.reparto === 'Attacco' ? { ...p, crediti: 400 } : p))
    const e = pareggiaPiano(bozza, spesoDa({}), 600, { posticipati: ['Attacco'] })
    expect(perReparto(e.piano).Attacco).toBe(400)
    // I 20 in eccesso escono dal reparto piu difensivo: la porta.
    expect(perReparto(e.piano).Porta).toBe(30)
  })

  it('segnala i crediti che non e possibile sistemare', () => {
    // Ho gia speso 620 in totale: nessun pareggio e possibile.
    const bozza: PianoReparto[] = [
      { reparto: 'Porta', crediti: 100 },
      { reparto: 'Difesa', crediti: 200 },
      { reparto: 'Centrocampo', crediti: 150 },
      { reparto: 'Attacco', crediti: 170 },
    ]
    const e = pareggiaPiano(
      bozza,
      spesoDa({ Porta: 100, Difesa: 200, Centrocampo: 150, Attacco: 170 }),
      600,
    )
    expect(e.nonSistemati).toBe(20)
    expect(sommaPiano(e.piano)).toBe(620) // resta lo sforamento, ma e dichiarato
  })

  it('quando invece mancano crediti li assegna al reparto piu offensivo', () => {
    const bozza = mio.map((p) => (p.reparto === 'Porta' ? { ...p, crediti: 20 } : p))
    const e = pareggiaPiano(bozza, spesoDa({}), 600, { posticipati: ['Porta'] })
    expect(perReparto(e.piano)).toEqual({
      Porta: 20,
      Difesa: 60,
      Centrocampo: 110,
      Attacco: 410,
    })
  })

  it('un piano gia in pari resta identico', () => {
    const e = pareggiaPiano(mio, spesoDa({}), 600)
    expect(perReparto(e.piano)).toEqual(perReparto(mio))
    expect(e.movimenti).toEqual([])
  })
})

describe('riequilibrio automatico dopo un acquisto che sfora', () => {
  const perReparto = (p: PianoReparto[]) =>
    Object.fromEntries(p.map((x) => [x.reparto, x.crediti]))

  const mio: PianoReparto[] = [
    { reparto: 'Porta', crediti: 50 },
    { reparto: 'Difesa', crediti: 60 },
    { reparto: 'Centrocampo', crediti: 110 },
    { reparto: 'Attacco', crediti: 380 },
  ]

  it('non fa nulla se il reparto e in regola', () => {
    const rosa = [g(['Por'], 40)]
    expect(riequilibraDopoAcquisto(rosa, mio, config, 'Porta')).toBeNull()
  })

  it('porta il reparto sforato a copertura prendendo dal piu difensivo', () => {
    // 60 spesi in porta su 50 di budget: sfora di 10.
    const rosa = [g(['Por'], 60)]
    const e = riequilibraDopoAcquisto(rosa, mio, config, 'Porta')!
    expect(perReparto(e.piano)).toEqual({
      Porta: 60,
      Difesa: 50,
      Centrocampo: 110,
      Attacco: 380,
    })
    expect(sommaPiano(e.piano)).toBe(600)
    // Il primo movimento e l'aumento del reparto sforato.
    expect(e.movimenti[0]).toEqual({ reparto: 'Porta', delta: 10 })
    expect(e.movimenti[1]).toEqual({ reparto: 'Difesa', delta: -10 })
  })

  it('salta i reparti che hanno gia impegnato il loro budget', () => {
    const rosa = [g(['Por'], 60), g(['Dc'], 60)]
    const e = riequilibraDopoAcquisto(rosa, mio, config, 'Porta')!
    expect(perReparto(e.piano)).toEqual({
      Porta: 60,
      Difesa: 60, // intoccabile: ci ha gia speso tutto
      Centrocampo: 100,
      Attacco: 380,
    })
  })

  it('lo sforamento di un reparto offensivo pesca comunque dal piu difensivo', () => {
    // 400 spesi in attacco su 380: sfora di 20.
    const rosa = [g(['Pc'], 400)]
    const e = riequilibraDopoAcquisto(rosa, mio, config, 'Attacco')!
    expect(perReparto(e.piano)).toEqual({
      Porta: 30, // i 20 escono dalla porta, il reparto piu difensivo
      Difesa: 60,
      Centrocampo: 110,
      Attacco: 400,
    })
    expect(sommaPiano(e.piano)).toBe(600)
  })

  it('dopo il riequilibrio nessun reparto risulta piu sforato', () => {
    const rosa = [g(['Por'], 60), g(['Dc'], 55), g(['C'], 120)]
    let piano = mio
    for (const reparto of ['Porta', 'Difesa', 'Centrocampo'] as Reparto[]) {
      const e = riequilibraDopoAcquisto(rosa, piano, config, reparto)
      if (e) piano = e.piano
    }
    const st = statiReparto(rosa, piano, config)
    for (const r of REPARTI) expect(st[r].sforato).toBe(false)
    expect(sommaPiano(piano)).toBe(600)
  })

  it('finche la spesa totale sta nei crediti il riequilibrio riesce sempre', () => {
    // 590 spesi su 600: c'e sempre da dove prendere.
    const rosa = [g(['Por'], 200), g(['Dc'], 200), g(['C'], 190)]
    let piano = mio
    for (const reparto of ['Porta', 'Difesa', 'Centrocampo'] as Reparto[]) {
      const e = riequilibraDopoAcquisto(rosa, piano, config, reparto)
      if (e) {
        expect(e.nonSistemati).toBe(0)
        piano = e.piano
      }
    }
    expect(sommaPiano(piano)).toBe(600)
  })
})

describe('la cifra impostata a mano vince sugli automatismi', () => {
  const spesoDa = (m: Partial<Record<Reparto, number>>) =>
    ({ Porta: 0, Difesa: 0, Centrocampo: 0, Attacco: 0, ...m }) as Record<Reparto, number>
  const perReparto = (p: PianoReparto[]) =>
    Object.fromEntries(p.map((x) => [x.reparto, x.crediti]))

  const mio: PianoReparto[] = [
    { reparto: 'Porta', crediti: 50 },
    { reparto: 'Difesa', crediti: 60 },
    { reparto: 'Centrocampo', crediti: 110 },
    { reparto: 'Attacco', crediti: 380 },
  ]

  it('un reparto escluso non viene mai toccato dal pareggio', () => {
    // L'utente scrive 150 in difesa: quel numero deve restare 150.
    const bozza = mio.map((p) => (p.reparto === 'Difesa' ? { ...p, crediti: 150 } : p))
    const e = pareggiaPiano(bozza, spesoDa({}), 600, { esclusi: ['Difesa'] })
    expect(perReparto(e.piano).Difesa).toBe(150)
    expect(sommaPiano(e.piano)).toBe(600)
  })

  it('se gli altri non bastano la cifra resta comunque intatta', () => {
    // Difesa a 500 ma gli altri hanno gia impegnato quasi tutto.
    const bozza = mio.map((p) => (p.reparto === 'Difesa' ? { ...p, crediti: 500 } : p))
    const e = pareggiaPiano(
      bozza,
      spesoDa({ Porta: 50, Centrocampo: 110, Attacco: 350 }),
      600,
      { esclusi: ['Difesa'] },
    )
    expect(perReparto(e.piano).Difesa).toBe(500) // intatta, come chiesto
    expect(e.nonSistemati).toBeGreaterThan(0) // la differenza viene dichiarata
  })

  it('il riequilibrio automatico attinge prima dai reparti non fissati', () => {
    // Porta e Attacco sono decisi dall'utente; il centrocampo no.
    const rosa = [g(['Dc'], 90)]
    const e = riequilibraDopoAcquisto(rosa, mio, config, 'Difesa', ['Porta', 'Attacco'])!
    expect(perReparto(e.piano)).toEqual({
      Porta: 50, // intatta: l'ha impostata l'utente
      Difesa: 90,
      Centrocampo: 80, // paga il reparto non fissato
      Attacco: 380,
    })
    expect(sommaPiano(e.piano)).toBe(600)
  })

  it('tocca i reparti fissati solo quando non ha alternative', () => {
    const rosa = [g(['Dc'], 200)]
    // Il centrocampo ha gia speso tutto: non puo dare nulla.
    const rosaConCC = [...rosa, g(['C'], 110)]
    const e = riequilibraDopoAcquisto(rosaConCC, mio, config, 'Difesa', ['Porta', 'Attacco'])!
    const p = perReparto(e.piano)
    expect(p.Difesa).toBe(200)
    expect(p.Centrocampo).toBe(110) // pavimento: quanto ha speso
    // I 140 restanti escono dai reparti fissati, partendo dal piu difensivo.
    expect(p.Porta).toBe(0)
    expect(p.Attacco).toBe(290)
    expect(sommaPiano(e.piano)).toBe(600)
  })

  it('il reparto appena coperto non viene poi risvuotato', () => {
    const rosa = [g(['Por'], 90)]
    const e = riequilibraDopoAcquisto(rosa, mio, config, 'Porta')!
    // Porta e il reparto sforato: sale a 90 e li resta, anche se sarebbe
    // il primo dell'ordine difensivo da cui attingere.
    expect(perReparto(e.piano).Porta).toBe(90)
    expect(sommaPiano(e.piano)).toBe(600)
  })
})

describe('eliminazione di un giocatore', () => {
  it('gli aggregati tornano al valore precedente', () => {
    const prima = [g(['Por'], 30), g(['C'], 12)]
    const aPrima = aggregati(prima, config)
    const stPrima = statiReparto(prima, piano, config)

    const conNuovo = [...prima, g(['W'], 25, 'Attacco')]
    const dopo = conNuovo.filter((x) => x.repartoAddebito !== 'Attacco')
    const aDopo = aggregati(dopo, config)
    const stDopo = statiReparto(dopo, piano, config)

    expect(aDopo).toEqual(aPrima)
    expect(stDopo.Attacco.speso).toBe(stPrima.Attacco.speso)
    expect(stDopo.Attacco.giocatori).toBe(stPrima.Attacco.giocatori)
  })
})

describe('ribilanciamento sui crediti residui', () => {
  it('ogni reparto si tiene lo speso e la somma resta esatta', () => {
    const rosa = [g(['Por'], 60), g(['Dc'], 40), g(['C'], 30)]
    const nuovo = ribilanciaPiano(rosa, piano, config)
    expect(sommaPiano(nuovo)).toBe(600)
    const st = statiReparto(rosa, nuovo, config)
    // Nessun reparto resta sotto quanto ha già speso.
    for (const r of REPARTI) expect(st[r].budget).toBeGreaterThanOrEqual(st[r].speso)
  })

  it('un reparto sforato rientra: dopo il ribilancio il budget copre lo speso', () => {
    const rosa = [g(['Por'], 90)] // budget Porta 42 → sforato di 48
    expect(statiReparto(rosa, piano, config).Porta.sforato).toBe(true)
    const nuovo = ribilanciaPiano(rosa, piano, config)
    const st = statiReparto(rosa, nuovo, config)
    expect(st.Porta.sforato).toBe(false)
    expect(sommaPiano(nuovo)).toBe(600)
  })

  it('con crediti residui negativi non mente su quanto è già impegnato', () => {
    // 700 spesi su 600 crediti: stato raggiungibile solo abbassando i crediti
    // totali a posteriori o importando un backup incoerente.
    const rosa = [g(['C'], 700)]
    const nuovo = ribilanciaPiano(rosa, piano, config)
    for (const p of nuovo) expect(Number.isFinite(p.crediti)).toBe(true)

    const st = statiReparto(rosa, nuovo, config)
    // Nessun reparto scende sotto il proprio speso: il budget del centrocampo
    // resta 700 e la somma lo dichiara, invece di far tornare i conti a 600.
    for (const r of REPARTI) expect(st[r].budget).toBeGreaterThanOrEqual(st[r].speso)
    expect(sommaPiano(nuovo)).toBe(700)
  })
})

describe('protezioni contro NaN e stati incoerenti', () => {
  it('utilizzo con budget 0 non è NaN', () => {
    const pianoZero: PianoReparto[] = [
      { reparto: 'Porta', crediti: 0 },
      { reparto: 'Difesa', crediti: 0 },
      { reparto: 'Centrocampo', crediti: 600 },
      { reparto: 'Attacco', crediti: 0 },
    ]
    const st = statiReparto([g(['W'], 10, 'Attacco')], pianoZero, config)
    expect(st.Attacco.budget).toBe(0)
    expect(Number.isFinite(st.Attacco.utilizzo)).toBe(true)
    expect(livelloUtilizzo(st.Attacco.utilizzo)).toBe('sforato')
  })

  it('crediti residui negativi non rompono i calcoli', () => {
    const a = aggregati([g(['C'], 700)], config)
    expect(a.creditiResidui).toBe(-100)
    expect(offertaMassima(a, 'movimento')).toBe(0)
  })
})
