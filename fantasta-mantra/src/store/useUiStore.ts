import { create } from 'zustand'
import type { Reparto } from '../lib/tipi'

export type Tab = 'asta' | 'campo' | 'rosa' | 'budget' | 'impostazioni'

export interface Toast {
  id: number
  testo: string
  tono: 'ok' | 'avviso' | 'errore'
  /** etichetta dell'azione (es. "Annulla"); l'azione vive in `onAzione` */
  azione?: string
  onAzione?: () => void
  durata: number
}

interface StoreUi {
  tab: Tab
  filtroReparto: Reparto | null
  toasts: Toast[]
  vaiA: (tab: Tab) => void
  filtraReparto: (r: Reparto | null) => void
  mostraToast: (t: Omit<Toast, 'id' | 'durata'> & { durata?: number }) => number
  chiudiToast: (id: number) => void
}

let contatore = 0

export const useUiStore = create<StoreUi>()((set) => ({
  tab: 'asta',
  filtroReparto: null,
  toasts: [],

  vaiA: (tab) => set({ tab }),
  filtraReparto: (filtroReparto) => set({ filtroReparto }),

  mostraToast: ({ durata = 4000, ...t }) => {
    const id = ++contatore
    set((s) => ({ toasts: [...s.toasts, { ...t, id, durata }] }))
    return id
  },

  chiudiToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))
