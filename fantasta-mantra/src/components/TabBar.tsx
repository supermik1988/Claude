import { Coins, LayoutGrid, Settings, Users, Volleyball } from 'lucide-react'
import { useUiStore, type Tab } from '../store/useUiStore'

const VOCI: Array<{ id: Tab; label: string; Icona: typeof Coins }> = [
  { id: 'asta', label: 'Asta', Icona: Coins },
  { id: 'campo', label: 'Campo', Icona: Volleyball },
  { id: 'rosa', label: 'Rosa', Icona: Users },
  { id: 'budget', label: 'Budget', Icona: LayoutGrid },
  { id: 'impostazioni', label: 'Impost.', Icona: Settings },
]

export function TabBar() {
  const tab = useUiStore((s) => s.tab)
  const vaiA = useUiStore((s) => s.vaiA)

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-app-border dark:bg-app-card/95"
      style={{ paddingBottom: 'var(--sa-bottom)' }}
    >
      <ul className="mx-auto flex max-w-lg">
        {VOCI.map(({ id, label, Icona }) => {
          const attivo = tab === id
          return (
            <li key={id} className="flex-1">
              <button
                type="button"
                onClick={() => vaiA(id)}
                aria-current={attivo ? 'page' : undefined}
                className={`flex h-[60px] w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  attivo
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icona size={22} strokeWidth={attivo ? 2.4 : 1.8} />
                {label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
