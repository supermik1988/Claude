import { useState } from 'react'
import { ChevronRight, Plus, TriangleAlert } from 'lucide-react'
import { CardCrediti } from '../components/CardCrediti'
import { GrigliaReparti } from '../components/GrigliaReparti'
import { SheetAcquisto } from '../components/SheetAcquisto'
import { riepilogoScoperti } from '../lib/matching'
import { useAggregati, useClassificaModuli } from '../hooks/useCalcoli'
import { useAstaStore } from '../store/useAstaStore'
import { useUiStore } from '../store/useUiStore'

export function Asta() {
  const [sheetAperto, setSheetAperto] = useState(false)
  const agg = useAggregati()
  const rosa = useAstaStore((s) => s.rosa)
  const config = useAstaStore((s) => s.config)
  const vaiA = useUiStore((s) => s.vaiA)
  const classifica = useClassificaModuli()
  const migliore = classifica[0]

  return (
    <div className="space-y-3">
      {agg.creditiResidui < 0 && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-500/15 px-3 py-2 text-sm font-semibold text-rose-600 ring-1 ring-rose-500/40 dark:text-rose-300">
          <TriangleAlert size={18} className="mt-0.5 shrink-0" />
          <span>
            Hai speso {agg.creditiSpesi} crediti su {config.creditiTotali}: sei in rosso di{' '}
            {-agg.creditiResidui}. Controlla i crediti totali in Impostazioni o correggi la rosa.
          </span>
        </div>
      )}

      <CardCrediti />

      <GrigliaReparti />

      {rosa.length > 0 && migliore && (
        <button
          type="button"
          onClick={() => vaiA('campo')}
          className="flex w-full items-center gap-2 rounded-xl bg-white px-3 py-3 text-left shadow-sm ring-1 ring-slate-200 active:scale-[0.99] dark:bg-app-card dark:ring-app-border"
        >
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Miglior modulo
            </div>
            <div className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
              {migliore.modulo.nome} · {migliore.slotCoperti}/11
              {migliore.slotScoperti.length > 0 && (
                <span className="font-normal text-slate-500 dark:text-slate-400">
                  {' '}
                  — mancano {riepilogoScoperti(migliore.slotScoperti)}
                </span>
              )}
            </div>
          </div>
          <ChevronRight size={20} className="shrink-0 text-slate-400" />
        </button>
      )}

      {rosa.length === 0 && (
        <p className="px-2 pb-2 text-center text-sm text-slate-500 dark:text-slate-400">
          Nessun giocatore in rosa. Tocca <b>+</b> per registrare il primo acquisto.
        </p>
      )}

      <button
        type="button"
        onClick={() => setSheetAperto(true)}
        aria-label="Nuovo acquisto"
        className="fixed right-4 z-30 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xl shadow-emerald-900/30 active:scale-95 active:bg-emerald-700"
        style={{ bottom: 'calc(var(--tabbar-h) + var(--sa-bottom) + 16px)' }}
      >
        <Plus size={32} strokeWidth={2.6} />
      </button>

      <SheetAcquisto aperto={sheetAperto} onChiudi={() => setSheetAperto(false)} />
    </div>
  )
}
