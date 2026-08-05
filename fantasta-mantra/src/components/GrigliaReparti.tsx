import { fmtCr, livelloUtilizzo } from '../lib/calcoli'
import { COLORE_REPARTO, REPARTI, RUOLI_PER_REPARTO } from '../lib/ruoli'
import type { Reparto } from '../lib/tipi'
import { useStatiReparto } from '../hooks/useCalcoli'
import { useUiStore } from '../store/useUiStore'

const COLORE_BARRA: Record<ReturnType<typeof livelloUtilizzo>, string> = {
  ok: 'bg-emerald-500',
  attenzione: 'bg-amber-400',
  sforato: 'bg-rose-500',
}

interface Props {
  /** tap su un reparto: di default filtra la rosa e apre il tab Rosa */
  onReparto?: (r: Reparto) => void
}

export function GrigliaReparti({ onReparto }: Props) {
  const stati = useStatiReparto()
  const filtraReparto = useUiStore((s) => s.filtraReparto)
  const vaiA = useUiStore((s) => s.vaiA)

  const apri = (r: Reparto) => {
    if (onReparto) return onReparto(r)
    filtraReparto(r)
    vaiA('rosa')
  }

  return (
    <section className="grid grid-cols-2 gap-2">
      {REPARTI.map((reparto) => {
        const st = stati[reparto]
        const livello = livelloUtilizzo(st.utilizzo)
        const pieno = Math.min(100, Math.max(0, st.utilizzo))
        return (
          <button
            key={reparto}
            type="button"
            onClick={() => apri(reparto)}
            className="rounded-xl bg-white p-2.5 text-left shadow-sm ring-1 ring-slate-200 active:scale-[0.98] dark:bg-app-card dark:ring-app-border"
          >
            <div className="flex items-baseline justify-between gap-1">
              <span
                className={`min-w-0 truncate text-xs font-black uppercase tracking-wide ${COLORE_REPARTO[reparto].testo}`}
              >
                {reparto}
              </span>
              <span
                className={`tnum text-lg font-bold ${
                  st.sforato ? 'text-rose-500' : 'text-slate-800 dark:text-slate-100'
                }`}
              >
                {fmtCr(st.residuo)}
              </span>
            </div>

            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className={`h-full rounded-full ${COLORE_BARRA[livello]}`}
                style={{ width: `${pieno}%` }}
              />
            </div>

            <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
              <span className="tnum">
                {st.giocatori} {st.giocatori === 1 ? 'giocatore' : 'giocatori'}
              </span>
              {st.sforato ? (
                <span className="font-semibold text-rose-500">
                  sforato di {fmtCr(-st.residuo)}
                </span>
              ) : (
                <span className="tnum">
                  {fmtCr(st.speso)} di {fmtCr(st.budget)}
                </span>
              )}
            </div>

            <div className="mt-1 text-[10px] font-medium tracking-wide text-slate-400 dark:text-slate-500">
              {RUOLI_PER_REPARTO[reparto].join(' · ')}
            </div>
          </button>
        )
      })}
    </section>
  )
}
