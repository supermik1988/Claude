import { useEffect } from 'react'
import { Undo2, X } from 'lucide-react'
import { useUiStore, type Toast } from '../store/useUiStore'

const TONI: Record<Toast['tono'], string> = {
  ok: 'bg-slate-900 text-white dark:bg-app-card2 dark:ring-1 dark:ring-app-border',
  avviso: 'bg-amber-500 text-amber-950',
  errore: 'bg-rose-600 text-white',
}

function Riga({ toast }: { toast: Toast }) {
  const chiudi = useUiStore((s) => s.chiudiToast)

  useEffect(() => {
    const t = window.setTimeout(() => chiudi(toast.id), toast.durata)
    return () => window.clearTimeout(t)
  }, [toast, chiudi])

  return (
    <div
      className={`pointer-events-auto flex items-center gap-2 rounded-xl px-3 py-2.5 shadow-xl ${TONI[toast.tono]}`}
      style={{ animation: 'toast-in .18s ease-out' }}
      role="status"
    >
      <span className="min-w-0 flex-1 text-sm font-medium">{toast.testo}</span>
      {toast.azione && (
        <button
          type="button"
          onClick={() => {
            toast.onAzione?.()
            chiudi(toast.id)
          }}
          className="flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg bg-white/20 px-2.5 text-sm font-bold"
        >
          <Undo2 size={15} />
          {toast.azione}
        </button>
      )}
      <button
        type="button"
        aria-label="Chiudi"
        onClick={() => chiudi(toast.id)}
        className="shrink-0 opacity-70"
      >
        <X size={16} />
      </button>
    </div>
  )
}

export function Toaster() {
  const toasts = useUiStore((s) => s.toasts)
  if (toasts.length === 0) return null
  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[60] mx-auto flex max-w-lg flex-col gap-2 px-3"
      style={{ bottom: 'calc(var(--tabbar-h) + var(--sa-bottom) + 12px)' }}
    >
      {toasts.map((t) => (
        <Riga key={t.id} toast={t} />
      ))}
    </div>
  )
}
