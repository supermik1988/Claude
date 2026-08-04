import { fmtCr, livelloUtilizzo } from '../lib/calcoli'
import { REPARTI, RUOLI_PER_REPARTO, STILE_REPARTO } from '../lib/ruoli'
import type { RuoloMantra } from '../lib/tipi'
import { useStatiRuolo } from '../hooks/useCalcoli'
import { useUiStore } from '../store/useUiStore'

const COLORE_BARRA: Record<ReturnType<typeof livelloUtilizzo>, string> = {
  ok: 'bg-emerald-500',
  attenzione: 'bg-amber-400',
  sforato: 'bg-rose-500',
}

interface Props {
  /** tap su un ruolo: filtra la rosa e apre il tab Rosa */
  onRuolo?: (r: RuoloMantra) => void
}

export function GrigliaRuoli({ onRuolo }: Props) {
  const stati = useStatiRuolo()
  const filtraRuolo = useUiStore((s) => s.filtraRuolo)
  const vaiA = useUiStore((s) => s.vaiA)

  const apri = (r: RuoloMantra) => {
    if (onRuolo) return onRuolo(r)
    filtraRuolo(r)
    vaiA('rosa')
  }

  return (
    <section className="space-y-2">
      {REPARTI.map((reparto) => (
        <div key={reparto}>
          <h3 className="mb-1 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {reparto}
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {RUOLI_PER_REPARTO[reparto].map((r) => {
              const st = stati[r]
              const livello = livelloUtilizzo(st.utilizzo)
              const pieno = Math.min(100, Math.max(0, st.utilizzo))
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => apri(r)}
                  className="min-h-[62px] rounded-xl bg-white p-2 text-left shadow-sm ring-1 ring-slate-200 active:scale-[0.98] dark:bg-app-card dark:ring-app-border"
                >
                  <div className="flex items-baseline justify-between gap-1">
                    <span
                      className={`text-sm font-black ${STILE_REPARTO[reparto].testo}`}
                    >
                      {r}
                    </span>
                    <span
                      className={`tnum text-sm font-bold ${
                        st.sforato ? 'text-rose-500' : 'text-slate-700 dark:text-slate-200'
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
                      {st.slotPresi}/{st.slotObiettivo} slot
                    </span>
                    {st.sforato ? (
                      <span className="font-semibold text-rose-500">
                        sforato di {fmtCr(-st.residuo)}
                      </span>
                    ) : (
                      <span className="tnum">di {fmtCr(st.budget)}</span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </section>
  )
}
