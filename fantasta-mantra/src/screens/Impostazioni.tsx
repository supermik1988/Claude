import { useMemo, useRef, useState } from 'react'
import { Download, Share, Smartphone, TriangleAlert, Upload } from 'lucide-react'
import { ImportListone } from '../components/ImportListone'
import { creaBackup, leggiBackup, scaricaBackup } from '../lib/storage'
import type { ConfigLega } from '../lib/tipi'
import { useAstaStore } from '../store/useAstaStore'
import { useListoneStore } from '../store/useListoneStore'
import { useUiStore } from '../store/useUiStore'

type CampoConfig = keyof ConfigLega

const CAMPI: Array<{ chiave: CampoConfig; label: string }> = [
  { chiave: 'creditiTotali', label: 'Crediti totali' },
  { chiave: 'numeroSquadre', label: 'Numero squadre' },
  { chiave: 'rosaMin', label: 'Rosa minima' },
  { chiave: 'rosaMax', label: 'Rosa massima' },
  { chiave: 'portieriMin', label: 'Portieri min' },
  { chiave: 'portieriMax', label: 'Portieri max' },
  { chiave: 'movimentoMin', label: 'Movimento min' },
  { chiave: 'movimentoMax', label: 'Movimento max' },
]

export function Impostazioni() {
  const config = useAstaStore((s) => s.config)
  const setConfig = useAstaStore((s) => s.setConfig)
  const resetAsta = useAstaStore((s) => s.resetAsta)
  const resetTotale = useAstaStore((s) => s.resetTotale)
  const importaStato = useAstaStore((s) => s.importaStato)
  const listoneImportato = useListoneStore((s) => s.importato)
  const setListoneImportato = useListoneStore((s) => s.setImportato)
  const mostraToast = useUiStore((s) => s.mostraToast)

  const [bozza, setBozza] = useState<ConfigLega>(config)
  const [conListone, setConListone] = useState(false)
  const [conferma, setConferma] = useState<null | {
    titolo: string
    testo: string
    azione: () => void
    passo: 1 | 2
  }>(null)
  const inputBackup = useRef<HTMLInputElement>(null)

  const modificato = useMemo(
    () => CAMPI.some(({ chiave }) => bozza[chiave] !== config[chiave]),
    [bozza, config],
  )

  const avvisiCoerenza = useMemo(() => {
    const out: string[] = []
    if (bozza.portieriMin + bozza.movimentoMin !== bozza.rosaMin)
      out.push(
        `Portieri min + movimento min = ${bozza.portieriMin + bozza.movimentoMin}, ma la rosa minima è ${bozza.rosaMin}.`,
      )
    if (bozza.portieriMax + bozza.movimentoMax !== bozza.rosaMax)
      out.push(
        `Portieri max + movimento max = ${bozza.portieriMax + bozza.movimentoMax}, ma la rosa massima è ${bozza.rosaMax}.`,
      )
    return out
  }, [bozza])

  const salvaConfig = () => {
    setConfig(bozza)
    mostraToast({ testo: 'Impostazioni salvate', tono: 'ok' })
  }

  const esporta = () => {
    const s = useAstaStore.getState()
    const backup = creaBackup(
      {
        config: s.config,
        piano: s.piano,
        rosa: s.rosa,
        astaAvviata: s.astaAvviata,
        moduloAttivo: s.moduloAttivo,
        schieramento: s.schieramento,
      },
      conListone ? listoneImportato : null,
    )
    scaricaBackup(backup)
    mostraToast({ testo: 'Backup esportato', tono: 'ok' })
  }

  const importaFile = async (file: File) => {
    const esito = leggiBackup(await file.text())
    if (!esito.ok || !esito.stato) {
      mostraToast({ testo: esito.errore ?? 'Backup non valido', tono: 'errore' })
      return
    }
    const stato = esito.stato
    const listone = esito.listone
    setConferma({
      titolo: 'Importare il backup?',
      testo: `Sovrascrive rosa, piano budget e impostazioni con i dati del file (${stato.rosa.length} giocatori)${listone ? ', listone incluso' : ''}. L'operazione non è reversibile.`,
      passo: 1,
      azione: () => {
        importaStato(stato)
        if (listone) setListoneImportato(listone)
        setBozza(stato.config)
        setConferma(null)
        mostraToast({ testo: 'Backup importato', tono: 'ok' })
      },
    })
  }

  const chiediConferma = (titolo: string, testo: string, azione: () => void) =>
    setConferma({ titolo, testo, azione, passo: 1 })

  return (
    <div className="space-y-3">
      <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-app-card dark:ring-app-border">
        <header className="bg-slate-100 px-3 py-1.5 dark:bg-app-card2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
            Regole della lega
          </h3>
        </header>
        <div className="grid grid-cols-2 gap-2 p-3">
          {CAMPI.map(({ chiave, label }) => (
            <label key={chiave} className="block">
              <span className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {label}
              </span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={String(bozza[chiave])}
                onChange={(e) =>
                  setBozza((b) => ({
                    ...b,
                    [chiave]: Number(e.target.value.replace(/\D/g, '') || 0),
                  }))
                }
                className="tnum h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-bold text-slate-900 outline-none focus:border-emerald-500 dark:border-app-border dark:bg-app-card2 dark:text-white"
              />
            </label>
          ))}
        </div>

        {avvisiCoerenza.length > 0 && (
          <ul className="space-y-1 px-3 pb-3">
            {avvisiCoerenza.map((a) => (
              <li
                key={a}
                className="flex items-start gap-1.5 rounded-lg bg-amber-400/15 px-2 py-1.5 text-xs text-amber-700 dark:text-amber-300"
              >
                <TriangleAlert size={14} className="mt-0.5 shrink-0" />
                {a}
              </li>
            ))}
          </ul>
        )}

        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={salvaConfig}
            disabled={!modificato}
            className="h-12 w-full rounded-xl bg-emerald-600 text-sm font-bold text-white disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-app-card2 dark:disabled:text-slate-500"
          >
            Salva impostazioni
          </button>
        </div>
      </section>

      <ImportListone />

      <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-app-card dark:ring-app-border">
        <header className="bg-slate-100 px-3 py-1.5 dark:bg-app-card2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
            Backup
          </h3>
        </header>
        <div className="space-y-2 p-3">
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={conListone}
              onChange={(e) => setConListone(e.target.checked)}
              className="h-5 w-5 accent-emerald-600"
            />
            Includi anche il listone importato
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={esporta}
              className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 text-sm font-semibold text-white dark:bg-app-card2"
            >
              <Download size={16} /> Esporta
            </button>
            <button
              type="button"
              onClick={() => inputBackup.current?.click()}
              className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-white text-sm font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-app-card dark:text-slate-200 dark:ring-app-border"
            >
              <Upload size={16} /> Importa
            </button>
          </div>
          <input
            ref={inputBackup}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void importaFile(f)
              e.target.value = ''
            }}
          />
        </div>
      </section>

      <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-app-card dark:ring-app-border">
        <header className="bg-slate-100 px-3 py-1.5 dark:bg-app-card2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
            Azzeramento
          </h3>
        </header>
        <div className="space-y-2 p-3">
          <button
            type="button"
            onClick={() =>
              chiediConferma(
                "Azzerare l'asta?",
                'Cancella tutti i giocatori acquistati e la formazione schierata. Impostazioni e piano budget restano invariati.',
                () => {
                  resetAsta()
                  setConferma(null)
                  mostraToast({ testo: 'Asta azzerata', tono: 'ok' })
                },
              )
            }
            className="min-h-[48px] w-full rounded-xl bg-white text-sm font-semibold text-rose-600 ring-1 ring-rose-300 dark:bg-app-card dark:ring-rose-500/40"
          >
            Reset asta (mantiene config e budget)
          </button>
          <button
            type="button"
            onClick={() =>
              chiediConferma(
                'Ripristinare tutto ai valori di fabbrica?',
                'Cancella rosa, piano budget, impostazioni e nomi memorizzati. Il listone importato resta.',
                () => {
                  resetTotale()
                  setBozza(useAstaStore.getState().config)
                  setConferma(null)
                  mostraToast({ testo: 'Applicazione ripristinata', tono: 'ok' })
                },
              )
            }
            className="min-h-[48px] w-full rounded-xl bg-rose-600 text-sm font-bold text-white"
          >
            Reset totale
          </button>
        </div>
      </section>

      <section className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:bg-app-card dark:ring-app-border">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-800 dark:text-slate-100">
          <Smartphone size={16} /> Installare sul telefono
        </h3>
        <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
          <li>
            <b>iPhone (Safari):</b> tocca <Share size={12} className="inline" /> Condividi →{' '}
            <b>Aggiungi a schermata Home</b>.
          </li>
          <li>
            <b>Android (Chrome):</b> menu ⋮ → <b>Installa app</b> / Aggiungi a schermata Home.
          </li>
          <li>
            Una volta installata funziona <b>completamente offline</b>: tutti i dati restano sul
            telefono.
          </li>
        </ul>
      </section>

      {conferma && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <button
            type="button"
            aria-label="Chiudi"
            onClick={() => setConferma(null)}
            className="absolute inset-0 bg-black/60"
          />
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-4 shadow-2xl dark:bg-app-card">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {conferma.titolo}
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{conferma.testo}</p>
            {conferma.passo === 2 && (
              <p className="mt-2 text-sm font-bold text-rose-600 dark:text-rose-300">
                Sei sicuro? Questa è la conferma definitiva.
              </p>
            )}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConferma(null)}
                className="h-12 rounded-xl bg-slate-200 text-sm font-semibold text-slate-700 dark:bg-app-card2 dark:text-slate-200"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={() =>
                  conferma.passo === 1
                    ? setConferma({ ...conferma, passo: 2 })
                    : conferma.azione()
                }
                className="h-12 rounded-xl bg-rose-600 text-sm font-bold text-white"
              >
                {conferma.passo === 1 ? 'Continua' : 'Confermo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
