import { stileRuolo } from '../lib/ruoli'
import type { RuoloMantra } from '../lib/tipi'

interface Props {
  ruolo: RuoloMantra
  /** pieno = ruolo di addebito / selezionato; outline = ruolo secondario */
  variante?: 'pieno' | 'outline'
  dimensione?: 'sm' | 'md'
  className?: string
}

export function ChipRuolo({ ruolo, variante = 'outline', dimensione = 'sm', className = '' }: Props) {
  const stile = stileRuolo(ruolo)
  const base =
    dimensione === 'sm'
      ? 'text-[11px] px-1.5 py-0.5 min-w-[26px]'
      : 'text-sm px-2.5 py-1 min-w-[34px]'
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border font-bold leading-none tracking-tight ${base} ${
        variante === 'pieno' ? stile.pieno : `bg-transparent ${stile.outline}`
      } ${className}`}
    >
      {ruolo}
    </span>
  )
}

interface ToggleProps {
  ruolo: RuoloMantra
  attivo: boolean
  disabilitato?: boolean
  onToggle: (r: RuoloMantra) => void
}

/** Chip a 44px di lato: touch target conforme anche con le dita di fretta. */
export function ChipRuoloToggle({ ruolo, attivo, disabilitato, onToggle }: ToggleProps) {
  const stile = stileRuolo(ruolo)
  return (
    <button
      type="button"
      disabled={disabilitato}
      onClick={() => onToggle(ruolo)}
      aria-pressed={attivo}
      className={`h-11 min-w-11 rounded-xl border-2 px-3 text-base font-bold transition-colors ${
        attivo ? stile.pieno : `border-slate-300 dark:border-slate-600 ${stile.testo}`
      } ${disabilitato ? 'cursor-not-allowed opacity-30' : 'active:scale-95'}`}
    >
      {ruolo}
    </button>
  )
}
