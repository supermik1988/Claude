import { Minus, Plus } from 'lucide-react'
import { NOME_RUOLO, stileRuolo } from '../lib/ruoli'
import type { PianoRuolo, RuoloMantra } from '../lib/tipi'

interface Props {
  riga: PianoRuolo
  crediti: number
  slotPresi: number
  onChange: (ruolo: RuoloMantra, patch: Partial<PianoRuolo>) => void
}

export function RigaBudget({ riga, crediti, slotPresi, onChange }: Props) {
  const stile = stileRuolo(riga.ruolo)

  const setPerc = (v: number) =>
    onChange(riga.ruolo, { percentuale: Math.max(0, Math.min(100, Math.round(v))) })

  return (
    <div className="border-b border-slate-100 px-3 py-2.5 last:border-0 dark:border-app-border">
      <div className="flex items-center gap-2">
        <span className={`w-9 shrink-0 text-sm font-black ${stile.testo}`}>{riga.ruolo}</span>
        <span className="min-w-0 flex-1 truncate text-xs text-slate-500 dark:text-slate-400">
          {NOME_RUOLO[riga.ruolo]}
        </span>

        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={String(riga.percentuale)}
          onChange={(e) => setPerc(Number(e.target.value.replace(/\D/g, '') || 0))}
          aria-label={`Percentuale ${riga.ruolo}`}
          className="tnum h-10 w-14 rounded-lg border border-slate-300 bg-white text-center text-base font-bold text-slate-900 outline-none focus:border-emerald-500 dark:border-app-border dark:bg-app-card2 dark:text-white"
        />
        <span className="text-xs text-slate-400">%</span>

        <span className="tnum w-14 shrink-0 text-right text-sm font-bold text-slate-700 dark:text-slate-200">
          {crediti} cr
        </span>
      </div>

      <div className="mt-1.5 flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={40}
          step={1}
          value={Math.min(40, riga.percentuale)}
          onChange={(e) => setPerc(Number(e.target.value))}
          aria-label={`Slider percentuale ${riga.ruolo}`}
          className={`range-app min-w-0 flex-1 ${stile.testo}`}
        />

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label={`Meno slot ${riga.ruolo}`}
            onClick={() =>
              onChange(riga.ruolo, { slotObiettivo: Math.max(0, riga.slotObiettivo - 1) })
            }
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-200 text-slate-700 active:scale-95 dark:bg-app-card2 dark:text-slate-200"
          >
            <Minus size={16} />
          </button>
          <span className="tnum w-10 text-center text-sm font-bold text-slate-800 dark:text-slate-100">
            {slotPresi}/{riga.slotObiettivo}
          </span>
          <button
            type="button"
            aria-label={`Più slot ${riga.ruolo}`}
            onClick={() =>
              onChange(riga.ruolo, { slotObiettivo: Math.min(34, riga.slotObiettivo + 1) })
            }
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-200 text-slate-700 active:scale-95 dark:bg-app-card2 dark:text-slate-200"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
