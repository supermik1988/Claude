import { TabBar } from './components/TabBar'
import { Toaster } from './components/Toaster'
import { Asta } from './screens/Asta'
import { Budget } from './screens/Budget'
import { Campo } from './screens/Campo'
import { Impostazioni } from './screens/Impostazioni'
import { Rosa } from './screens/Rosa'
import { useUiStore, type Tab } from './store/useUiStore'

const TITOLI: Record<Tab, string> = {
  asta: 'Asta',
  campo: 'Campo',
  rosa: 'La mia rosa',
  budget: 'Piano budget',
  impostazioni: 'Impostazioni',
}

function App() {
  const tab = useUiStore((s) => s.tab)

  return (
    <div className="mx-auto flex min-h-full max-w-lg flex-col">
      <header
        className="sticky top-0 z-30 border-b border-slate-200 bg-slate-50/90 px-3 backdrop-blur dark:border-app-border dark:bg-app-bg/90"
        style={{ paddingTop: 'var(--sa-top)' }}
      >
        <h1 className="flex h-11 items-center text-base font-bold text-slate-900 dark:text-white">
          {TITOLI[tab]}
          <span className="ml-auto text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Mantra
          </span>
        </h1>
      </header>

      <main
        className="flex-1 px-3 pt-3"
        style={{
          paddingBottom: 'calc(var(--tabbar-h) + var(--sa-bottom) + 24px)',
          paddingLeft: 'max(12px, var(--sa-left))',
          paddingRight: 'max(12px, var(--sa-right))',
        }}
      >
        {tab === 'asta' && <Asta />}
        {tab === 'campo' && <Campo />}
        {tab === 'rosa' && <Rosa />}
        {tab === 'budget' && <Budget />}
        {tab === 'impostazioni' && <Impostazioni />}
      </main>

      <Toaster />
      <TabBar />
    </div>
  )
}

export default App
