import { fmtCr } from '../lib/calcoli'
import { REPARTO_DI } from '../lib/ruoli'
import type { Giocatore } from '../lib/tipi'
import { ChipRuolo } from './ChipRuolo'

interface Props {
  giocatore: Giocatore
  onApriMenu: (g: Giocatore) => void
}

export function RigaGiocatore({ giocatore: g, onApriMenu }: Props) {
  return (
    <button
      type="button"
      onClick={() => onApriMenu(g)}
      className="flex min-h-[56px] w-full items-center gap-2 border-b border-slate-100 px-3 py-2 text-left last:border-0 active:bg-slate-100 dark:border-app-border dark:active:bg-app-card2"
    >
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold text-slate-900 dark:text-white">{g.nome}</div>
        <div className="mt-0.5 flex flex-wrap items-center gap-1">
          {/* Pieni i ruoli del reparto su cui è addebitato, in outline gli altri */}
          {g.ruoli.map((r) => (
            <ChipRuolo
              key={r}
              ruolo={r}
              variante={REPARTO_DI[r] === g.repartoAddebito ? 'pieno' : 'outline'}
            />
          ))}
          {g.squadraSerieA && (
            <span className="text-[11px] uppercase text-slate-500 dark:text-slate-400">
              {g.squadraSerieA}
            </span>
          )}
        </div>
      </div>
      <span className="tnum shrink-0 text-lg font-bold text-slate-800 dark:text-slate-100">
        {fmtCr(g.prezzo)}
      </span>
    </button>
  )
}
