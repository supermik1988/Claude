import { Lock, Minus, Plus } from 'lucide-react'
import { fmtCr } from '../lib/calcoli'
import { COLORE_REPARTO, RUOLI_PER_REPARTO } from '../lib/ruoli'
import type { PianoReparto, Reparto } from '../lib/tipi'
import { SliderCrediti } from './SliderCrediti'

interface Props {
  riga: PianoReparto
  /** crediti totali della lega, per la percentuale mostrata a lato */
  creditiTotali: number
  speso: number
  giocatori: number
  /** budget deciso a mano dall'utente: il riequilibrio automatico lo evita */
  fissato?: boolean
  onChange: (reparto: Reparto, crediti: number) => void
}

/** Scatti rapidi: in asta si aggiusta a colpi di 5 o 10 crediti. */
const PASSO = 5

export function RigaBudget({
  riga,
  creditiTotali,
  speso,
  giocatori,
  fissato,
  onChange,
}: Props) {
  const stile = COLORE_REPARTO[riga.reparto]
  const percentuale = creditiTotali > 0 ? Math.round((riga.crediti / creditiTotali) * 100) : 0
  const residuo = riga.crediti - speso

  const set = (v: number) => onChange(riga.reparto, Math.max(0, Math.min(creditiTotali, v)))

  return (
    <div className="border-b border-slate-100 px-3 py-3 last:border-0 dark:border-app-border">
      <div className="flex items-baseline gap-2">
        <span className={`flex items-center gap-1 text-sm font-black ${stile.testo}`}>
          {riga.reparto.toUpperCase()}
          {fissato && <Lock size={11} aria-label="impostato a mano" />}
        </span>
        <span className="min-w-0 flex-1 truncate text-[11px] text-slate-400 dark:text-slate-500">
          {RUOLI_PER_REPARTO[riga.reparto].join(' · ')}
        </span>
        <span className="tnum text-[11px] text-slate-500 dark:text-slate-400">
          {percentuale}%
        </span>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          aria-label={`Meno crediti ${riga.reparto}`}
          onClick={() => set(riga.crediti - PASSO)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700 active:scale-95 dark:bg-app-card2 dark:text-slate-200"
        >
          <Minus size={18} />
        </button>

        <div className="relative min-w-0 flex-1">
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={String(riga.crediti)}
            onChange={(e) => set(Number(e.target.value.replace(/\D/g, '') || 0))}
            aria-label={`Crediti ${riga.reparto}`}
            className="tnum h-11 w-full rounded-lg border border-slate-300 bg-white pr-9 text-center text-lg font-bold text-slate-900 outline-none focus:border-emerald-500 dark:border-app-border dark:bg-app-card2 dark:text-white"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
            cr
          </span>
        </div>

        <button
          type="button"
          aria-label={`Più crediti ${riga.reparto}`}
          onClick={() => set(riga.crediti + PASSO)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700 active:scale-95 dark:bg-app-card2 dark:text-slate-200"
        >
          <Plus size={18} />
        </button>
      </div>

      <SliderCrediti
        valore={Math.min(creditiTotali, riga.crediti)}
        max={creditiTotali}
        onChange={set}
        etichetta={`Slider crediti ${riga.reparto}`}
        colore={stile.barra}
      />

      <p className="tnum text-[11px] text-slate-500 dark:text-slate-400">
        {giocatori === 0
          ? 'nessun acquisto'
          : `${giocatori} ${giocatori === 1 ? 'giocatore' : 'giocatori'} · spesi ${fmtCr(speso)}`}
        {speso > 0 && (
          <>
            {' · '}
            <span className={residuo < 0 ? 'font-semibold text-rose-500' : ''}>
              {residuo < 0 ? `sforato di ${fmtCr(-residuo)}` : `restano ${fmtCr(residuo)}`}
            </span>
          </>
        )}
      </p>
    </div>
  )
}
