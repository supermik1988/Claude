import { useRef, useState } from 'react'
import { FileUp, RotateCcw } from 'lucide-react'
import { parseFileListone, type EsitoImport } from '../lib/listone'
import { ChipRuolo } from './ChipRuolo'
import { LISTONE_PREDEFINITO, useListoneStore } from '../store/useListoneStore'
import { useUiStore } from '../store/useUiStore'

export function ImportListone() {
  const importato = useListoneStore((s) => s.importato)
  const setImportato = useListoneStore((s) => s.setImportato)
  const ripristina = useListoneStore((s) => s.ripristinaPredefinito)
  const mostraToast = useUiStore((s) => s.mostraToast)

  const inputFile = useRef<HTMLInputElement>(null)
  const [anteprima, setAnteprima] = useState<EsitoImport | null>(null)
  const [inCorso, setInCorso] = useState(false)

  const attivo = importato ?? LISTONE_PREDEFINITO

  const scegliFile = async (file: File) => {
    setInCorso(true)
    try {
      const esito = await parseFileListone(file)
      setAnteprima(esito)
    } catch (e) {
      setAnteprima({
        ok: false,
        errore: `Non sono riuscito a leggere il file: ${(e as Error).message}`,
        intestazioniLette: [],
        righeLette: 0,
        voci: [],
        scartate: [],
        ruoliIgnoti: [],
        nomeFile: file.name,
      })
    } finally {
      setInCorso(false)
      if (inputFile.current) inputFile.current.value = ''
    }
  }

  const conferma = () => {
    if (!anteprima?.ok) return
    setImportato({
      voci: anteprima.voci,
      importatoIl: Date.now(),
      nomeFile: anteprima.nomeFile,
    })
    setAnteprima(null)
    mostraToast({ testo: `Listone aggiornato: ${anteprima.voci.length} calciatori`, tono: 'ok' })
  }

  return (
    <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-app-card dark:ring-app-border">
      <header className="bg-slate-100 px-3 py-1.5 dark:bg-app-card2">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
          Listone
        </h3>
      </header>

      <div className="space-y-3 p-3">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {importato
            ? `Listone importato il ${new Date(importato.importatoIl).toLocaleDateString('it-IT')} — ${importato.voci.length} calciatori`
            : `Listone predefinito ${LISTONE_PREDEFINITO.stagione ?? ''} — ${attivo.voci.length} calciatori`}
        </p>

        <input
          ref={inputFile}
          type="file"
          accept=".xlsx,.xls,.csv,.txt"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void scegliFile(f)
          }}
        />

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={inCorso}
            onClick={() => inputFile.current?.click()}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 text-sm font-semibold text-white active:bg-slate-900 disabled:opacity-50 dark:bg-app-card2"
          >
            <FileUp size={16} /> {inCorso ? 'Lettura…' : 'Importa listone'}
          </button>
          <button
            type="button"
            disabled={!importato}
            onClick={() => {
              ripristina()
              mostraToast({ testo: 'Ripristinato il listone predefinito', tono: 'ok' })
            }}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-white text-sm font-semibold text-slate-700 ring-1 ring-slate-200 disabled:opacity-40 dark:bg-app-card dark:text-slate-200 dark:ring-app-border"
          >
            <RotateCcw size={16} /> Predefinito
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Scarica il file aggiornato dal tuo account su{' '}
          <span className="font-mono">fantacalcio.it/quotazioni-fantacalcio</span> (formato{' '}
          <b>.xlsx</b> o <b>.csv</b>) e caricalo qui. Vengono lette le colonne Mantra{' '}
          <span className="font-mono">RM</span>, <span className="font-mono">Qt.A M</span>,{' '}
          <span className="font-mono">FVM M</span>. L'import non tocca la rosa già acquistata.
        </p>

        {anteprima && (
          <div className="rounded-xl bg-slate-100 p-3 dark:bg-app-card2">
            {anteprima.ok ? (
              <>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Anteprima di {anteprima.nomeFile}
                </p>
                <ul className="mt-1 space-y-0.5 text-xs text-slate-600 dark:text-slate-300">
                  <li>{anteprima.righeLette} righe lette</li>
                  <li>{anteprima.voci.length} calciatori validi</li>
                  <li>{anteprima.scartate.length} righe scartate</li>
                  {anteprima.ruoliIgnoti.length > 0 && (
                    <li className="text-amber-600 dark:text-amber-400">
                      {anteprima.ruoliIgnoti.length} ruoli non riconosciuti (
                      {[...new Set(anteprima.ruoliIgnoti.map((r) => r.codice))]
                        .slice(0, 5)
                        .join(', ')}
                      )
                    </li>
                  )}
                </ul>

                <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Prime 5 voci interpretate
                </p>
                <ul className="mt-1 space-y-1">
                  {anteprima.voci.slice(0, 5).map((v, i) => (
                    <li key={i} className="flex items-center gap-1.5 text-xs">
                      <span className="min-w-0 flex-1 truncate font-semibold text-slate-800 dark:text-slate-100">
                        {v.nome}
                      </span>
                      <span className="text-slate-500">{v.squadra}</span>
                      {v.ruoli.map((r) => (
                        <ChipRuolo key={r} ruolo={r} />
                      ))}
                      <span className="tnum w-8 text-right font-bold text-slate-700 dark:text-slate-200">
                        {v.quotaMantra ?? '—'}
                      </span>
                    </li>
                  ))}
                </ul>

                {anteprima.scartate.length > 0 && (
                  <details className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    <summary className="cursor-pointer font-semibold">
                      Dettaglio righe scartate
                    </summary>
                    <ul className="mt-1 space-y-0.5">
                      {anteprima.scartate.slice(0, 20).map((s, i) => (
                        <li key={i}>
                          riga {s.riga}: {s.motivo}
                          {s.contenuto ? ` (${s.contenuto})` : ''}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAnteprima(null)}
                    className="h-11 rounded-xl bg-white text-sm font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-app-card dark:text-slate-200 dark:ring-app-border"
                  >
                    Annulla
                  </button>
                  <button
                    type="button"
                    onClick={conferma}
                    className="h-11 rounded-xl bg-emerald-600 text-sm font-bold text-white"
                  >
                    Sostituisci listone
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-rose-600 dark:text-rose-300">
                  {anteprima.errore}
                </p>
                {anteprima.intestazioniLette.length > 0 && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Intestazioni lette: {anteprima.intestazioniLette.join(' · ')}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setAnteprima(null)}
                  className="mt-3 h-11 w-full rounded-xl bg-white text-sm font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-app-card dark:text-slate-200 dark:ring-app-border"
                >
                  Chiudi
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
