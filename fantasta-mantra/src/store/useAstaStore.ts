import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  CONFIG_DEFAULT,
  PIANO_DEFAULT,
  adattaPiano,
  riequilibraDopoAcquisto,
  type EsitoPareggio,
} from '../lib/calcoli'
import { MODULO_DEFAULT, getModulo } from '../lib/moduli'
import { compatibile, matchingMassimo, riposiziona } from '../lib/matching'
import { isReparto } from '../lib/ruoli'
import { CHIAVE_STATO, leggiStato, nuovoId } from '../lib/storage'
import type {
  ConfigLega,
  Giocatore,
  PianoReparto,
  Reparto,
  RuoloMantra,
  StatoApp,
} from '../lib/tipi'

export interface DatiAcquisto {
  nome: string
  squadraSerieA?: string
  ruoli: RuoloMantra[]
  repartoAddebito: Reparto
  prezzo: number
}

export interface EsitoAcquisto {
  id: string
  /** cosa ha spostato il riequilibrio automatico, null se non è servito */
  riequilibrio: EsitoPareggio | null
}

interface AzioniAsta {
  aggiungiGiocatore: (dati: DatiAcquisto) => EsitoAcquisto
  modificaGiocatore: (id: string, dati: DatiAcquisto) => EsitoPareggio | null
  /** porta il budget di un reparto sforato a copertura, prendendo dagli altri */
  riequilibra: (reparto: Reparto) => EsitoPareggio | null
  eliminaGiocatore: (id: string) => void
  annullaUltimo: () => Giocatore | null

  setConfig: (config: ConfigLega) => void
  /** `fissati` sostituisce l'elenco dei reparti impostati a mano dall'utente */
  setPiano: (piano: PianoReparto[], fissati?: Reparto[]) => void

  cambiaModulo: (moduloId: string) => { inPanchina: Giocatore[] }
  assegnaSlot: (slotId: string, giocatoreId: string | null) => void
  liberaGiocatore: (giocatoreId: string) => void
  schieraAutomaticamente: () => void
  svuotaCampo: () => void

  aggiungiNomeRecente: (nome: string) => void
  importaStato: (stato: StatoApp) => void
  resetAsta: () => void
  resetTotale: () => void
}

export interface StoreAsta extends StatoApp, AzioniAsta {
  nomiRecenti: string[]
  /**
   * Reparti il cui budget è stato deciso a mano: il riequilibrio automatico
   * ci attinge solo quando non ha alternative. Un'impostazione esplicita
   * dell'utente vale più di un automatismo.
   */
  fissati: Reparto[]
}

const statoIniziale = (): StatoApp => ({
  config: { ...CONFIG_DEFAULT },
  piano: PIANO_DEFAULT.map((p) => ({ ...p })),
  rosa: [],
  astaAvviata: false,
  moduloAttivo: MODULO_DEFAULT,
  schieramento: {},
})

/** Rimuove dal campo i riferimenti a giocatori non più in rosa. */
function pulisciSchieramento(
  schieramento: Record<string, string | null>,
  rosa: Giocatore[],
): Record<string, string | null> {
  const validi = new Set(rosa.map((g) => g.id))
  const out: Record<string, string | null> = {}
  for (const [slotId, gid] of Object.entries(schieramento)) {
    out[slotId] = gid && validi.has(gid) ? gid : null
  }
  return out
}

export const useAstaStore = create<StoreAsta>()(
  persist(
    (set, get) => ({
      ...statoIniziale(),
      nomiRecenti: [],
      fissati: [],

      aggiungiGiocatore: (dati) => {
        const id = nuovoId()
        const giocatore: Giocatore = {
          id,
          nome: dati.nome.trim(),
          squadraSerieA: dati.squadraSerieA?.trim() || undefined,
          ruoli: [...dati.ruoli],
          repartoAddebito: dati.repartoAddebito,
          prezzo: Math.round(dati.prezzo),
          timestamp: Date.now(),
        }
        set((s) => ({ rosa: [...s.rosa, giocatore], astaAvviata: true }))
        get().aggiungiNomeRecente(giocatore.nome)
        return { id, riequilibrio: get().riequilibra(dati.repartoAddebito) }
      },

      modificaGiocatore: (id, dati) => {
        set((s) => {
          const rosa = s.rosa.map((g) =>
            g.id === id
              ? {
                  ...g,
                  nome: dati.nome.trim(),
                  squadraSerieA: dati.squadraSerieA?.trim() || undefined,
                  ruoli: [...dati.ruoli],
                  repartoAddebito: dati.repartoAddebito,
                  prezzo: Math.round(dati.prezzo),
                }
              : g,
          )
          // Cambiando i ruoli il giocatore può non essere più compatibile
          // con lo slot che occupa: in quel caso torna in panchina.
          const modulo = getModulo(s.moduloAttivo)
          const perId = new Map(rosa.map((g) => [g.id, g]))
          const schieramento = { ...s.schieramento }
          for (const slot of modulo.slot) {
            const gid = schieramento[slot.id]
            if (!gid) continue
            const g = perId.get(gid)
            if (!g || !compatibile(g, slot)) schieramento[slot.id] = null
          }
          return { rosa, schieramento }
        })
        return get().riequilibra(dati.repartoAddebito)
      },

      /**
       * Riequilibrio automatico del budget dopo una spesa: se il reparto ha
       * sforato, il suo budget sale a quanto ha davvero speso e la differenza
       * arriva dagli altri, mai sotto il loro impegno. Ritorna cosa ha fatto,
       * perché l'utente lo deve vedere: il piano è suo e glielo stiamo
       * riscrivendo.
       */
      riequilibra: (reparto) => {
        const s = get()
        const esito = riequilibraDopoAcquisto(s.rosa, s.piano, s.config, reparto, s.fissati)
        if (esito) set({ piano: esito.piano })
        return esito
      },

      eliminaGiocatore: (id) =>
        set((s) => {
          const rosa = s.rosa.filter((g) => g.id !== id)
          return { rosa, schieramento: pulisciSchieramento(s.schieramento, rosa) }
        }),

      annullaUltimo: () => {
        const s = get()
        if (s.rosa.length === 0) return null
        let ultimo = s.rosa[0]
        for (const g of s.rosa) if (g.timestamp >= ultimo.timestamp) ultimo = g
        const rosa = s.rosa.filter((g) => g.id !== ultimo.id)
        set({ rosa, schieramento: pulisciSchieramento(s.schieramento, rosa) })
        return ultimo
      },

      setConfig: (config) =>
        set((s) => ({
          config,
          // Il piano è in crediti: se cambia il monte crediti va riscalato,
          // altrimenti la somma dei reparti non tornerebbe più.
          piano:
            config.creditiTotali === s.config.creditiTotali
              ? s.piano
              : adattaPiano(s.piano, config.creditiTotali),
        })),
      setPiano: (piano, fissati) =>
        set(fissati === undefined ? { piano } : { piano, fissati }),

      cambiaModulo: (moduloId) => {
        const s = get()
        if (moduloId === s.moduloAttivo) return { inPanchina: [] }
        const { schieramento, inPanchina } = riposiziona(
          s.rosa,
          moduloId,
          s.moduloAttivo,
          s.schieramento,
        )
        set({ moduloAttivo: moduloId, schieramento })
        return { inPanchina }
      },

      assegnaSlot: (slotId, giocatoreId) =>
        set((s) => {
          const schieramento = { ...s.schieramento }
          // Un giocatore può occupare un solo slot: lo si libera dal precedente.
          if (giocatoreId) {
            for (const [k, v] of Object.entries(schieramento)) {
              if (v === giocatoreId) schieramento[k] = null
            }
          }
          schieramento[slotId] = giocatoreId
          return { schieramento }
        }),

      liberaGiocatore: (giocatoreId) =>
        set((s) => {
          const schieramento = { ...s.schieramento }
          for (const [k, v] of Object.entries(schieramento)) {
            if (v === giocatoreId) schieramento[k] = null
          }
          return { schieramento }
        }),

      schieraAutomaticamente: () =>
        set((s) => ({
          schieramento: matchingMassimo(getModulo(s.moduloAttivo).slot, s.rosa),
        })),

      svuotaCampo: () => set({ schieramento: {} }),

      aggiungiNomeRecente: (nome) =>
        set((s) => {
          const pulito = nome.trim()
          if (!pulito) return {}
          const senzaDuplicati = s.nomiRecenti.filter(
            (n) => n.toLowerCase() !== pulito.toLowerCase(),
          )
          return { nomiRecenti: [pulito, ...senzaDuplicati].slice(0, 200) }
        }),

      importaStato: (stato) => set({ ...stato, fissati: [] }),

      resetAsta: () =>
        set({ rosa: [], schieramento: {}, astaAvviata: false }),

      resetTotale: () => set({ ...statoIniziale(), nomiRecenti: [], fissati: [] }),
    }),
    {
      name: CHIAVE_STATO,
      // Da non alzare: senza una funzione `migrate` un cambio di versione fa
      // scartare a Zustand lo stato salvato, cioè la rosa dell'utente. Le
      // conversioni di formato le fa `leggiStato` dentro `merge`, che gira
      // a ogni caricamento e regge sia il formato vecchio sia quello nuovo.
      version: 1,
      partialize: (s) => ({
        config: s.config,
        piano: s.piano,
        rosa: s.rosa,
        astaAvviata: s.astaAvviata,
        moduloAttivo: s.moduloAttivo,
        schieramento: s.schieramento,
        nomiRecenti: s.nomiRecenti,
        fissati: s.fissati,
      }),
      merge: (persisted, corrente) => {
        const raw = (persisted ?? {}) as Record<string, unknown>
        const stato = leggiStato(raw)
        const nomiRecenti = Array.isArray(raw.nomiRecenti)
          ? (raw.nomiRecenti as unknown[]).filter((n): n is string => typeof n === 'string')
          : []
        const fissati = Array.isArray(raw.fissati)
          ? (raw.fissati as unknown[]).filter((r): r is Reparto => typeof r === 'string' && isReparto(r))
          : []
        return { ...corrente, ...stato, nomiRecenti, fissati }
      },
    },
  ),
)
