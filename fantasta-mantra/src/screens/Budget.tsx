import { useEffect, useMemo, useState } from 'react'
import { Check, RotateCcw, Scale, Wand2 } from 'lucide-react'
import { PIANO_DEFAULT, budgetRuoli, normalizzaPiano, ribilanciaPiano } from '../lib/calcoli'
import { REPARTI, RUOLI_PER_REPARTO } from '../lib/ruoli'
import type { PianoRuolo, RuoloMantra } from '../lib/tipi'
import { RigaBudget } from '../components/RigaBudget'
import { useStatiRuolo } from '../hooks/useCalcoli'
import { useAstaStore } from '../store/useAstaStore'
import { useUiStore } from '../store/useUiStore'

export function Budget() {
  const piano = useAstaStore((s) => s.piano)
  const config = useAstaStore((s) => s.config)
  const rosa = useAstaStore((s) => s.rosa)
  const setPiano = useAstaStore((s) => s.setPiano)
  const stati = useStatiRuolo()
  const mostraToast = useUiStore((s) => s.mostraToast)

  // Il piano si modifica in bozza: si salva solo quando somma a 100 (§7.3).
  const [bozza, setBozza] = useState<PianoRuolo[]>(piano)
  const [confermaRibilancia, setConfermaRibilancia] = useState(false)

  useEffect(() => setBozza(piano), [piano])

  const somma = useMemo(() => bozza.reduce((s, p) => s + p.percentuale, 0), [bozza])
  const crediti = useMemo(() => budgetRuoli(bozza, config), [bozza, config])
  const modificato = useMemo(
    () =>
      bozza.some((p, i) => {
        const o = piano[i]
        return !o || o.percentuale !== p.percentuale || o.slotObiettivo !== p.slotObiettivo
      }),
    [bozza, piano],
  )

  const slotPor = bozza.find((p) => p.ruolo === 'Por')?.slotObiettivo ?? 0
  const slotTotali = bozza.reduce((s, p) => s + p.slotObiettivo, 0)
  const slotMovimento = slotTotali - slotPor

  const avvisiSlot: string[] = []
  if (slotTotali < config.rosaMin || slotTotali > config.rosaMax)
    avvisiSlot.push(
      `Slot totali ${slotTotali}: fuori dalla forbice ${config.rosaMin}-${config.rosaMax}`,
    )
  if (slotPor < config.portieriMin || slotPor > config.portieriMax)
    avvisiSlot.push(
      `Slot portieri ${slotPor}: fuori dalla forbice ${config.portieriMin}-${config.portieriMax}`,
    )
  if (slotMovimento < config.movimentoMin || slotMovimento > config.movimentoMax)
    avvisiSlot.push(
      `Slot di movimento ${slotMovimento}: fuori dalla forbice ${config.movimentoMin}-${config.movimentoMax}`,
    )

  const aggiorna = (ruolo: RuoloMantra, patch: Partial<PianoRuolo>) =>
    setBozza((prec) => prec.map((p) => (p.ruolo === ruolo ? { ...p, ...patch } : p)))

  const salva = () => {
    if (somma !== 100) return
    setPiano(bozza)
    mostraToast({ testo: 'Piano budget salvato', tono: 'ok' })
  }

  const ribilancia = () => {
    const nuovo = ribilanciaPiano(rosa, piano, config)
    setPiano(nuovo)
    setConfermaRibilancia(false)
    mostraToast({ testo: 'Budget ribilanciato sui crediti residui', tono: 'ok' })
  }

  return (
    <div className="space-y-3">
      {/* Barra somma sticky */}
      <div
        className="sticky z-20 -mx-3 px-3 pt-1 pb-2"
        style={{ top: 'calc(var(--sa-top) + 44px)' }}
      >
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 shadow-sm ring-1 ${
            somma === 100
              ? 'bg-emerald-500/15 text-emerald-700 ring-emerald-500/40 dark:text-emerald-300'
              : 'bg-rose-500/15 text-rose-600 ring-rose-500/40 dark:text-rose-300'
          }`}
        >
          <span className="tnum flex-1 text-sm font-bold">
            Totale: {somma}%
            {somma !== 100 && (
              <span className="font-semibold">
                {' '}
                — {somma > 100 ? `eccedi di ${somma - 100}` : `mancano ${100 - somma}`}
              </span>
            )}
          </span>
          {somma !== 100 && (
            <button
              type="button"
              onClick={() => setBozza((p) => normalizzaPiano(p))}
              className="h-9 rounded-lg bg-white px-3 text-xs font-bold text-slate-800 shadow active:scale-95 dark:bg-app-card2 dark:text-white"
            >
              Normalizza a 100%
            </button>
          )}
        </div>
      </div>

      {REPARTI.map((reparto) => (
        <section
          key={reparto}
          className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-app-card dark:ring-app-border"
        >
          <header className="bg-slate-100 px-3 py-1.5 dark:bg-app-card2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              {reparto}
            </h3>
          </header>
          {RUOLI_PER_REPARTO[reparto].map((r) => {
            const riga = bozza.find((p) => p.ruolo === r)
            if (!riga) return null
            return (
              <RigaBudget
                key={r}
                riga={riga}
                crediti={crediti[r]}
                slotPresi={stati[r].slotPresi}
                onChange={aggiorna}
              />
            )
          })}
        </section>
      ))}

      <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:bg-app-card dark:ring-app-border">
        <div className="flex justify-between text-sm">
          <span className="text-slate-500 dark:text-slate-400">Slot obiettivo</span>
          <span className="tnum font-bold">
            {slotTotali} ({slotPor} Por + {slotMovimento} mov.)
          </span>
        </div>
        {avvisiSlot.length > 0 && (
          <ul className="mt-2 space-y-1">
            {avvisiSlot.map((a) => (
              <li
                key={a}
                className="rounded-lg bg-amber-400/15 px-2 py-1.5 text-xs text-amber-700 dark:text-amber-300"
              >
                {a}
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        type="button"
        onClick={salva}
        disabled={somma !== 100 || !modificato}
        className="flex h-13 min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-base font-bold text-white active:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-app-card dark:disabled:text-slate-500"
      >
        <Check size={20} />
        {somma === 100 ? 'Salva piano' : 'Somma diversa da 100%'}
      </button>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setBozza(PIANO_DEFAULT.map((p) => ({ ...p })))}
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
              I ruoli già completati vedranno il budget azzerato a quanto speso, e i{' '}
              {Math.max(0, config.creditiTotali - rosa.reduce((s, g) => s + g.prezzo, 0))} crediti
              residui verranno ridistribuiti sui ruoli ancora aperti in proporzione alle
              percentuali attuali. L'operazione sovrascrive il piano.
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
