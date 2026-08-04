import type { Giocatore, SlotModulo } from '../lib/tipi'
import { compatibile } from '../lib/matching'
import { ChipRuolo } from './ChipRuolo'

interface Props {
  giocatori: Giocatore[]
  /** se valorizzato, evidenzia chi può occupare lo slot in attesa */
  slotInAttesa: SlotModulo | null
  onTap: (g: Giocatore) => void
}

export function Panchina({ giocatori, slotInAttesa, onTap }: Props) {
  if (giocatori.length === 0) {
    return (
      <p className="py-3 text-center text-xs text-slate-500 dark:text-slate-400">
        Nessun giocatore in panchina.
      </p>
    )
  }

  return (
    <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 py-2">
      {giocatori.map((g) => {
        const idoneo = slotInAttesa ? compatibile(g, slotInAttesa) : true
        return (
          <button
            key={g.id}
            type="button"
            onClick={() => onTap(g)}
            className={`flex h-14 w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-1 ring-1 transition-opacity ${
              idoneo
                ? 'bg-white ring-slate-200 active:scale-95 dark:bg-app-card dark:ring-app-border'
                : 'bg-white/60 opacity-40 ring-slate-200 dark:bg-app-card/60 dark:ring-app-border'
            }`}
          >
            <span className="max-w-full truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
              {g.nome}
            </span>
            <span className="flex gap-0.5">
              {g.ruoli.slice(0, 3).map((r) => (
                <ChipRuolo key={r} ruolo={r} />
              ))}
            </span>
          </button>
        )
      })}
    </div>
  )
}
