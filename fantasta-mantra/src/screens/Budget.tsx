import { useEffect, useMemo, useState } from 'react'
import { Check, RotateCcw, Scale, Wand2 } from 'lucide-react'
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
  const setPiano = useAstaStore((s) => s.setPiano)
  const stati = useStatiReparto()
  const mostraToast = useUiStore((s) => s.mostraToast)

  // Il piano si modifica in bozza e si salva solo quando i quattro reparti
  // sommano esattamente al monte crediti.
  const [bozza, setBozza] = useState<PianoReparto[]>(piano)
  const [confermaRibilancia, setConfermaRibilancia] = useState(false)
  // Reparti toccati a mano, dal meno al più recente: il pareggio li intacca
  // per ultimi, per non disfare la cifra appena scritta.
  const [modificati, setModificati] = useState<Reparto[]>([])

  useEffect(() => {
    setBozza(piano)
    setModificati([])
  }, [piano])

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

  const aggiorna = (reparto: Reparto, crediti: number) => {
    setBozza((prec) => prec.map((p) => (p.reparto === reparto ? { ...p, crediti } : p)))
    setModificati((prec) => [...prec.filter((r) => r !== reparto), reparto])
  }

  const pareggia = () => {
    const speso = Object.fromEntries(
      REPARTI.map((r) => [r, stati[r].speso]),
    ) as Record<Reparto, number>
    const esito = pareggiaPiano(bozza, speso, config.creditiTotali, modificati)
    setBozza(esito.piano)

    if (esito.nonSistemati > 0) {
      mostraToast({
        testo: `Restano ${esito.nonSistemati} crediti in eccesso: gli altri reparti hanno già speso tutto e non posso portarli sotto il loro impegno.`,
        tono: 'avviso',
        durata: 7000,
      })
      return
    }
    const descrizione = esito.movimenti
      .map((m) => `${m.delta > 0 ? '+' : ''}${m.delta} ${m.reparto.toLowerCase()}`)
      .join(', ')
    if (descrizione) mostraToast({ testo: `Pareggiato: ${descrizione}`, tono: 'ok' })
  }

  const salva = () => {
    if (differenza !== 0) return
    setPiano(bozza)
    mostraToast({ testo: 'Piano budget salvato', tono: 'ok' })
  }

  const ribilancia = () => {
    setPiano(ribilanciaPiano(rosa, piano, config))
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
          {differenza !== 0 && (
            <button
              type="button"
              onClick={pareggia}
              className="h-9 shrink-0 rounded-lg bg-white px-3 text-xs font-bold text-slate-800 shadow active:scale-95 dark:bg-app-card2 dark:text-white"
            >
              Pareggia a {fmtCr(config.creditiTotali)}
            </button>
          )}
        </div>
      </div>

      <p className="px-1 text-xs text-slate-500 dark:text-slate-400">
        Il budget si pianifica per reparto: in Mantra il modulo lo scegli durante l'asta, quindi
        i ruoli restano liberi. Un giocatore che ne tocca due (per esempio <b>C;T</b>) lo
        addebiti al reparto che preferisci al momento dell'acquisto.{' '}
        <b>Pareggia</b> prende i crediti dal reparto più difensivo che può ancora darli, senza
        mai scendere sotto quanto un reparto ha già speso.
      </p>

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
              onChange={aggiorna}
            />
          )
        })}
      </section>

      <button
        type="button"
        onClick={salva}
        disabled={differenza !== 0 || !modificato}
        className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-base font-bold text-white active:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-app-card dark:disabled:text-slate-500"
      >
        <Check size={20} />
        {differenza === 0 ? 'Salva piano' : `Totale diverso da ${fmtCr(config.creditiTotali)}`}
      </button>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setBozza(pianoDefault(config))}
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
          onClick={() => setBozza(piano)}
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
              L'operazione sovrascrive il piano.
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
