import { useRef, useState } from 'react'

interface Props {
  valore: number
  max: number
  min?: number
  onChange: (v: number) => void
  etichetta: string
  /** classe Tailwind del riempimento e del pomello (es. bg-emerald-500) */
  colore: string
}

/**
 * Slider che si muove **solo per trascinamento**.
 *
 * Un `<input type="range">` salta al punto toccato: durante l'asta basta
 * sfiorare la barra per stravolgere un budget senza accorgersene. Qui il
 * tocco non fa nulla e il valore si sposta in modo relativo, di quanto si
 * muove il dito: il pomello segue la mano ma non le va incontro.
 */
export function SliderCrediti({ valore, max, min = 0, onChange, etichetta, colore }: Props) {
  const pista = useRef<HTMLDivElement>(null)
  const trascino = useRef<{ partenzaX: number; partenzaValore: number; larghezza: number } | null>(
    null,
  )
  const [attivo, setAttivo] = useState(false)

  const intervallo = Math.max(1, max - min)
  const percentuale = Math.min(100, Math.max(0, ((valore - min) / intervallo) * 100))

  const limita = (v: number) => Math.round(Math.min(max, Math.max(min, v)))

  const inizio = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = pista.current
    if (!el) return
    const larghezza = el.getBoundingClientRect().width
    if (larghezza <= 0) return
    el.setPointerCapture(e.pointerId)
    trascino.current = { partenzaX: e.clientX, partenzaValore: valore, larghezza }
    setAttivo(true)
  }

  const muovi = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = trascino.current
    if (!t) return
    // Spostamento relativo: nessun salto verso il punto toccato.
    const delta = ((e.clientX - t.partenzaX) / t.larghezza) * intervallo
    const nuovo = limita(t.partenzaValore + delta)
    if (nuovo !== valore) onChange(nuovo)
  }

  const fine = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = pista.current
    if (el?.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
    trascino.current = null
    setAttivo(false)
  }

  const daTastiera = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const passo = e.key === 'PageUp' || e.key === 'PageDown' ? 10 : 1
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault()
      onChange(limita(valore + passo))
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault()
      onChange(limita(valore - passo))
    } else if (e.key === 'Home') {
      e.preventDefault()
      onChange(min)
    } else if (e.key === 'End') {
      e.preventDefault()
      onChange(max)
    }
  }

  return (
    <div
      ref={pista}
      role="slider"
      aria-label={etichetta}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={valore}
      tabIndex={0}
      onPointerDown={inizio}
      onPointerMove={muovi}
      onPointerUp={fine}
      onPointerCancel={fine}
      onKeyDown={daTastiera}
      // pan-y lascia scorrere la pagina in verticale e cattura l'orizzontale.
      className="relative flex h-9 w-full cursor-grab touch-pan-y items-center outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 active:cursor-grabbing"
    >
      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700">
        <div
          className={`h-full rounded-full ${colore}`}
          style={{ width: `${percentuale}%` }}
        />
      </div>
      <span
        className={`pointer-events-none absolute h-6 w-6 -translate-x-1/2 rounded-full border-[3px] border-white shadow-md transition-transform dark:border-slate-900 ${colore} ${
          attivo ? 'scale-125' : ''
        }`}
        style={{ left: `${percentuale}%` }}
      />
    </div>
  )
}
