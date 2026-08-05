import { useMemo, useState } from 'react'
import { Pencil, Trash2, X } from 'lucide-react'
import { fmtCr } from '../lib/calcoli'
import { REPARTI } from '../lib/ruoli'
import type { Giocatore, Reparto } from '../lib/tipi'
import { RigaGiocatore } from '../components/RigaGiocatore'
import { SheetAcquisto } from '../components/SheetAcquisto'
import { useAggregati } from '../hooks/useCalcoli'
import { useAstaStore } from '../store/useAstaStore'
import { useUiStore } from '../store/useUiStore'

type Ordinamento = 'reparto' | 'prezzo' | 'acquisto'

const ETICHETTE: Record<Ordinamento, string> = {
  reparto: 'Reparto',
  prezzo: 'Prezzo',
  acquisto: 'Acquisto',
}

export function Rosa() {
  const rosa = useAstaStore((s) => s.rosa)
  const config = useAstaStore((s) => s.config)
  const eliminaGiocatore = useAstaStore((s) => s.eliminaGiocatore)
  const filtroReparto = useUiStore((s) => s.filtroReparto)
  const filtraReparto = useUiStore((s) => s.filtraReparto)
  const mostraToast = useUiStore((s) => s.mostraToast)
  const agg = useAggregati()

  const [ordinamento, setOrdinamento] = useState<Ordinamento>('reparto')
  const [menuPer, setMenuPer] = useState<Giocatore | null>(null)
  const [idModifica, setIdModifica] = useState<string | null>(null)

  const filtrata = useMemo(
    () => (filtroReparto ? rosa.filter((g) => g.repartoAddebito === filtroReparto) : rosa),
    [rosa, filtroReparto],
  )

  const gruppi = useMemo(() => {
    if (ordinamento !== 'reparto') return null
    const out = new Map<Reparto, Giocatore[]>()
    for (const reparto of REPARTI) out.set(reparto, [])
    for (const g of filtrata) out.get(g.repartoAddebito)!.push(g)
    for (const lista of out.values()) lista.sort((a, b) => b.prezzo - a.prezzo)
    return out
  }, [filtrata, ordinamento])

  const lista = useMemo(() => {
    if (ordinamento === 'prezzo') return [...filtrata].sort((a, b) => b.prezzo - a.prezzo)
    if (ordinamento === 'acquisto')
      return [...filtrata].sort((a, b) => b.timestamp - a.timestamp)
    return filtrata
  }, [filtrata, ordinamento])

  const elimina = (g: Giocatore) => {
    eliminaGiocatore(g.id)
    setMenuPer(null)
    mostraToast({ testo: `${g.nome} eliminato dalla rosa`, tono: 'avviso' })
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-1 rounded-xl bg-slate-200 p-1 dark:bg-app-card">
          {(Object.keys(ETICHETTE) as Ordinamento[]).map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setOrdinamento(o)}
              className={`h-9 flex-1 rounded-lg text-xs font-bold ${
                ordinamento === o
                  ? 'bg-white text-slate-900 shadow dark:bg-app-card2 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {ETICHETTE[o]}
            </button>
          ))}
        </div>
      </div>

      {filtroReparto && (
        <button
          type="button"
          onClick={() => filtraReparto(null)}
          className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-500/40 dark:text-emerald-300"
        >
          Filtro: {filtroReparto}
          <X size={14} />
        </button>
      )}

      {filtrata.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          {rosa.length === 0 ? 'Nessun giocatore in rosa.' : 'Nessun giocatore in questo reparto.'}
        </p>
      ) : gruppi ? (
        REPARTI.map((reparto) => {
          const g = gruppi.get(reparto)!
          if (g.length === 0) return null
          const spesa = g.reduce((s, x) => s + x.prezzo, 0)
          return (
            <section
              key={reparto}
              className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-app-card dark:ring-app-border"
            >
              <header className="flex items-baseline justify-between bg-slate-100 px-3 py-1.5 dark:bg-app-card2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  {reparto} · {g.length}
                </h3>
                <span className="tnum text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {fmtCr(spesa)} cr
                </span>
              </header>
              {g.map((x) => (
                <RigaGiocatore key={x.id} giocatore={x} onApriMenu={setMenuPer} />
              ))}
            </section>
          )
        })
      ) : (
        <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-app-card dark:ring-app-border">
          {lista.map((x) => (
            <RigaGiocatore key={x.id} giocatore={x} onApriMenu={setMenuPer} />
          ))}
        </section>
      )}

      {rosa.length > 0 && (
        <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:bg-app-card dark:ring-app-border">
          <div className="flex justify-between text-sm">
            <span className="text-slate-500 dark:text-slate-400">Giocatori</span>
            <span className="tnum font-bold">
              {agg.nGiocatori} ({agg.nPortieri} Por + {agg.nMovimento} mov.)
            </span>
          </div>
          <div className="mt-1 flex justify-between text-sm">
            <span className="text-slate-500 dark:text-slate-400">Totale speso</span>
            <span className="tnum font-bold">
              {fmtCr(agg.creditiSpesi)} / {fmtCr(config.creditiTotali)} cr
            </span>
          </div>
          <div className="mt-1 flex justify-between text-sm">
            <span className="text-slate-500 dark:text-slate-400">Residui</span>
            <span
              className={`tnum font-bold ${agg.creditiResidui < 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}
            >
              {fmtCr(agg.creditiResidui)} cr
            </span>
          </div>
        </div>
      )}

      {/* Menu contestuale */}
      {menuPer && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          <button
            type="button"
            aria-label="Chiudi"
            onClick={() => setMenuPer(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div
            className="relative rounded-t-2xl bg-slate-50 p-4 dark:bg-app-bg"
            style={{
              animation: 'sheet-up .18s ease-out',
              paddingBottom: 'calc(var(--sa-bottom) + 16px)',
            }}
          >
            <p className="mb-3 truncate text-center font-bold text-slate-900 dark:text-white">
              {menuPer.nome} · {fmtCr(menuPer.prezzo)} cr
            </p>
            <button
              type="button"
              onClick={() => {
                setIdModifica(menuPer.id)
                setMenuPer(null)
              }}
              className="mb-2 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-white text-base font-semibold text-slate-800 ring-1 ring-slate-200 active:bg-slate-100 dark:bg-app-card dark:text-slate-100 dark:ring-app-border"
            >
              <Pencil size={20} /> Modifica
            </button>
            <button
              type="button"
              onClick={() => elimina(menuPer)}
              className="mb-2 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 text-base font-semibold text-white active:bg-rose-700"
            >
              <Trash2 size={20} /> Elimina
            </button>
            <button
              type="button"
              onClick={() => setMenuPer(null)}
              className="flex h-12 w-full items-center justify-center rounded-xl text-base font-semibold text-slate-500"
            >
              Annulla
            </button>
          </div>
        </div>
      )}

      <SheetAcquisto
        aperto={idModifica !== null}
        idModifica={idModifica}
        onChiudi={() => setIdModifica(null)}
      />
    </div>
  )
}
