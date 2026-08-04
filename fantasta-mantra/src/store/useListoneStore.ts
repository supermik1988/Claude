import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { STAGIONE_PREDEFINITA, listonePredefinito } from '../lib/listone'
import { CHIAVE_LISTONE } from '../lib/storage'
import type { Listone } from '../lib/tipi'

const PREDEFINITO = listonePredefinito()

interface StoreListone {
  /** null = si usa il listone incluso nel bundle */
  importato: Listone | null
  setImportato: (listone: Listone) => void
  ripristinaPredefinito: () => void
}

export const useListoneStore = create<StoreListone>()(
  persist(
    (set) => ({
      importato: null,
      setImportato: (listone) => set({ importato: listone }),
      ripristinaPredefinito: () => set({ importato: null }),
    }),
    {
      // Chiave separata dallo stato d'asta: azzerare l'asta non deve
      // perdere il listone, e viceversa (§9.4).
      name: CHIAVE_LISTONE,
      version: 1,
    },
  ),
)

/** Gerarchia delle fonti: import dell'utente → bundle (§9.2). */
export function listoneAttivo(importato: Listone | null): Listone {
  return importato ?? PREDEFINITO
}

export { PREDEFINITO as LISTONE_PREDEFINITO, STAGIONE_PREDEFINITA }
