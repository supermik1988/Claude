import type { VoceClassifica } from '../lib/matching'

interface Props {
  classifica: VoceClassifica[]
  attivo: string
  onSeleziona: (id: string) => void
}

export function SelettoreModulo({ classifica, attivo, onSeleziona }: Props) {
  return (
    <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 pb-1">
      {classifica.map(({ modulo, slotCoperti }) => {
        const sel = modulo.id === attivo
        return (
          <button
            key={modulo.id}
            type="button"
            onClick={() => onSeleziona(modulo.id)}
            className={`flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-bold transition-colors ${
              sel
                ? 'bg-emerald-600 text-white shadow'
                : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-app-card dark:text-slate-200 dark:ring-app-border'
            }`}
          >
            {modulo.nome}
            <span
              className={`tnum rounded px-1 text-[11px] font-bold ${
                sel
                  ? 'bg-white/25'
                  : slotCoperti === 11
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-200 text-slate-600 dark:bg-app-card2 dark:text-slate-300'
              }`}
            >
              {slotCoperti}/11
            </span>
          </button>
        )
      })}
    </div>
  )
}
