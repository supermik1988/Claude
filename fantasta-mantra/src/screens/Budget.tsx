import { useEffect, useMemo, useState } from 'react'
import { Check, Lock, RotateCcw, Scale, TriangleAlert, Wand2 } from 'lucide-react'
import { fmtCr, pareggiaPiano, pianoDefault, ribilanciaPiano, sommaPiano } from '../lib/calcoli'
import { REPARTI } from '../lib/ruoli'
import type { PianoReparto, Reparto } from '../lib/tipi'
import { RigaBudget } from '../components/RigaBudget'
import { useStatiReparto } from '../hooks/useCalcoli'
import { useAstaStore } from '../store/useAstaStore'
import { useUiStore } from '../store/useUiStore'

export function Budget() {
  const piano = useAstaStore((s) => s.piano)
  const config = useAstaStore((s) => s.config)
  const rosa = useAstaStore((s) => s.rosa)
  const fissati = useAstaStore((s) => s.fissati)
  const setPiano = useAstaStore((s) => s.setPiano)
  const stati = useStatiReparto()
  const mostraToast = useUiStore((s) => s.mostraToast)

  const [bozza, setBozza] = useState<PianoReparto[]>(piano)
  // Reparti toccati in questa sessione di modifica, dal meno al più recente.
  const [modificati, setModificati] = useState<Reparto[]>([])

  const [confermaRibilancia, setConfermaRibilancia] = useState(false)

  useEffect(() => {
    setBozza(piano)
    setModificati([])
  }, [piano])

  const speso = useMemo(
    () => Object.fromEntries(REPARTI.map((r) => [r, stati[r].speso])) as Record<Reparto, number>,
    [stati],
  )

  const somma = useMemo(() => sommaPiano(bozza), [bozza])
  const differenza = somma - config.creditiTotali

  const modificato = useMemo(
    () =>
      bozza.some((p) => {
        const o = piano.find((x) => x.reparto === p.reparto)
        return !o || o.crediti !== p.crediti
      }),
    [bozza, piano],
  )

  /**
   * La cifra scritta dall'utente è intoccabile: sono gli altri reparti ad
   * assorbire la differenza, subito, con la regola del pareggio. Così il
   * totale resta in pari senza chiedere un secondo gesto, e nessuna
   * automazione riscrive il numero appena digitato.
   */
  const aggiorna = (reparto: Reparto, crediti: number) => {
    const ordineModificati = [...modificati.filter((r) => r !== reparto), reparto]
    setModificati(ordineModificati)
    setBozza((prec) => {
      const conNuovo = prec.map((p) => (p.reparto === reparto ? { ...p, crediti } : p))
      // Si attinge prima dai reparti mai impostati a mano, poi da quelli
      // fissati in passato, e per ultimi da quelli appena scritti: una cifra
      // decisa dall'utente non deve sparire per compensare la successiva.
      const posticipati = [...new Set([...fissati, ...ordineModificati])].filter(
        (r) => r !== reparto,
      )
      return pareggiaPiano(conNuovo, speso, config.creditiTotali, {
        esclusi: [reparto],
        posticipati,
      }).piano
    })
  }

  const salva = () => {
    // I reparti impostati a mano restano tali: il riequilibrio automatico li
    // intaccherà solo se non ha alternative.
    setPiano(bozza, [...new Set([...fissati, ...modificati])])
    mostraToast({ testo: 'Piano budget salvato', tono: 'ok' })
  }

  const ripristinaDefault = () => {
    setPiano(pianoDefault(config), [])
    mostraToast({ testo: 'Piano riportato ai valori di default', tono: 'ok' })
  }

  const ribilancia = () => {
    setPiano(ribilanciaPiano(rosa, piano, config), [])
    setConfermaRibilancia(false)
    mostraToast({ testo: 'Budget ribilanciato sui crediti residui', tono: 'ok' })
  }

  const creditiResidui = config.creditiTotali - rosa.reduce((s, g) => s + g.prezzo, 0)

  return (
    <div className="space-y-3">
      {/* Barra somma sticky */}
      <div
        className="sticky z-20 -mx-3 px-3 pt-1 pb-2"
        style={{ top: 'calc(var(--sa-top) + 44px)' }}
      >
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 shadow-sm ring-1 ${
            differenza === 0
              ? 'bg-emerald-500/15 text-emerald-700 ring-emerald-500/40 dark:text-emerald-300'
              : 'bg-rose-500/15 text-rose-600 ring-rose-500/40 dark:text-rose-300'
          }`}
        >
          <span className="tnum flex-1 text-sm font-bold">
            Totale: {fmtCr(somma)} / {fmtCr(config.creditiTotali)} cr
            {differenza !== 0 && (
              <span className="font-semibold">
                {' '}
                — {differenza > 0 ? `eccedi di ${differenza}` : `mancano ${-differenza}`}
              </span>
            )}
          </span>
        </div>
      </div>

      {differenza > 0 && (
        <p className="flex items-start gap-1.5 rounded-xl bg-amber-400/15 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
          <TriangleAlert size={14} className="mt-0.5 shrink-0" />
          Gli altri reparti hanno già impegnato i loro crediti e non possono coprire la
          differenza. Puoi salvare lo stesso: il totale resterà sopra il monte crediti.
        </p>
      )}

      <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-app-card dark:ring-app-border">
        {REPARTI.map((reparto) => {
          const riga = bozza.find((p) => p.reparto === reparto)
          if (!riga) return null
          return (
            <RigaBudget
              key={reparto}
              riga={riga}
              creditiTotali={config.creditiTotali}
              speso={stati[reparto].speso}
              giocatori={stati[reparto].giocatori}
              fissato={fissati.includes(reparto) || modificati.includes(reparto)}
              onChange={aggiorna}
            />
          )
        })}
      </section>

      {(fissati.length > 0 || modificati.length > 0) && (
        <p className="flex items-start gap-1.5 px-1 text-xs text-slate-500 dark:text-slate-400">
          <Lock size={12} className="mt-0.5 shrink-0" />I reparti con il lucchetto li hai
          impostati tu: il riequilibrio automatico ci attinge solo se non ha altro da cui
          prendere.
        </p>
      )}

      <button
        type="button"
        onClick={salva}
        disabled={!modificato}
        className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-base font-bold text-white active:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-app-card dark:disabled:text-slate-500"
      >
        <Check size={20} /> Salva piano
      </button>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={ripristinaDefault}
          className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-white text-sm font-semibold text-slate-700 ring-1 ring-slate-200 active:bg-slate-100 dark:bg-app-card dark:text-slate-200 dark:ring-app-border"
        >
          <RotateCcw size={16} /> Piano di default
        </button>
        <button
          type="button"
          onClick={() => setConfermaRibilancia(true)}
          className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-white text-sm font-semibold text-slate-700 ring-1 ring-slate-200 active:bg-slate-100 dark:bg-app-card dark:text-slate-200 dark:ring-app-border"
        >
          <Scale size={16} /> Ribilancia
        </button>
      </div>

      {modificato && (
        <button
          type="button"
          onClick={() => {
            setBozza(piano)
            setModificati([])
          }}
          className="w-full py-2 text-sm font-semibold text-slate-500 dark:text-slate-400"
        >
          Annulla modifiche
        </button>
      )}

      {confermaRibilancia && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <button
            type="button"
            aria-label="Chiudi"
            onClick={() => setConfermaRibilancia(false)}
            className="absolute inset-0 bg-black/60"
          />
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-4 shadow-2xl dark:bg-app-card">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Wand2 size={18} /> Ribilanciare il budget?
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Ogni reparto si tiene quanto ha già speso, e i {fmtCr(Math.max(0, creditiResidui))}{' '}
              crediti che restano vengono ridistribuiti in proporzione alle quote attuali.
              L'operazione sovrascrive il piano e toglie i lucchetti.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfermaRibilancia(false)}
                className="h-12 rounded-xl bg-slate-200 text-sm font-semibold text-slate-700 dark:bg-app-card2 dark:text-slate-200"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={ribilancia}
                className="h-12 rounded-xl bg-emerald-600 text-sm font-bold text-white"
              >
                Ribilancia
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
