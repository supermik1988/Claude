import { useEffect, useMemo, useRef, useState } from 'react'
import { cerca, normalizzaNome } from '../lib/listone'
import type { VoceListone } from '../lib/tipi'
import { ChipRuolo } from './ChipRuolo'
import { useListone } from '../hooks/useCalcoli'
import { useAstaStore } from '../store/useAstaStore'

interface Props {
  valore: string
  onChange: (v: string) => void
  onSeleziona: (v: VoceListone) => void
  inputRef?: React.RefObject<HTMLInputElement | null>
}

export function AutocompleteGiocatore({ valore, onChange, onSeleziona, inputRef }: Props) {
  const listone = useListone()
  const rosa = useAstaStore((s) => s.rosa)
  const nomiRecenti = useAstaStore((s) => s.nomiRecenti)
  const [query, setQuery] = useState(valore)
  const [aperto, setAperto] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  // Debounce di ~120 ms: la lista non deve sfarfallare mentre si digita.
  useEffect(() => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setQuery(valore), 120)
    return () => window.clearTimeout(timer.current)
  }, [valore])

  const inRosa = useMemo(
    () => new Set(rosa.map((g) => normalizzaNome(g.nome))),
    [rosa],
  )

  const risultati = useMemo(() => cerca(listone.voci, query, 8), [listone, query])

  /** Fallback senza listone: i nomi già digitati in sessioni precedenti. */
  const suggerimentiRecenti = useMemo(() => {
    if (risultati.length > 0 || query.trim().length < 2) return []
    const q = normalizzaNome(query)
    return nomiRecenti.filter((n) => normalizzaNome(n).includes(q)).slice(0, 5)
  }, [risultati, nomiRecenti, query])

  const mostraLista = aperto && (risultati.length > 0 || suggerimentiRecenti.length > 0)

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        value={valore}
        onChange={(e) => {
          onChange(e.target.value)
          setAperto(true)
        }}
        onFocus={() => setAperto(true)}
        // Il blur va ritardato, altrimenti il tap su un risultato lo chiude prima.
        onBlur={() => window.setTimeout(() => setAperto(false), 150)}
        placeholder="Nome giocatore"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="next"
        className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 dark:border-app-border dark:bg-app-card2 dark:text-white"
      />

      {mostraLista && (
        <ul className="absolute inset-x-0 top-[52px] z-30 max-h-72 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white shadow-xl dark:border-app-border dark:bg-app-card2">
          {risultati.map((v) => {
            const preso = inRosa.has(v.nomeNormalizzato)
            return (
              <li key={`${v.id ?? v.nome}-${v.squadra ?? ''}`}>
                <button
                  type="button"
                  disabled={preso}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    if (preso) return
                    onSeleziona(v)
                    setAperto(false)
                  }}
                  className={`flex min-h-[48px] w-full items-center gap-2 border-b border-slate-100 px-3 py-2 text-left last:border-0 dark:border-app-border ${
                    preso ? 'opacity-45' : 'active:bg-slate-100 dark:active:bg-app-card'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-semibold text-slate-900 dark:text-white">
                        {v.nome}
                      </span>
                      {preso && (
                        <span className="shrink-0 rounded bg-slate-200 px-1 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          già preso
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1">
                      <span className="text-[11px] uppercase text-slate-500 dark:text-slate-400">
                        {v.squadra}
                      </span>
                      {v.ruoli.map((r) => (
                        <ChipRuolo key={r} ruolo={r} />
                      ))}
                    </div>
                  </div>
                  <span className="tnum shrink-0 text-right text-sm font-bold text-slate-700 dark:text-slate-200">
                    {v.quotaMantra ?? '—'}
                  </span>
                </button>
              </li>
            )
          })}

          {suggerimentiRecenti.map((n) => (
            <li key={`recente-${n}`}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(n)
                  setAperto(false)
                }}
                className="flex min-h-[48px] w-full items-center gap-2 border-b border-slate-100 px-3 py-2 text-left last:border-0 dark:border-app-border"
              >
                <span className="truncate text-slate-700 dark:text-slate-200">{n}</span>
                <span className="ml-auto text-[10px] uppercase text-slate-400">recente</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
