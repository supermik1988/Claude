import { Plus } from 'lucide-react'
import { REPARTO_DI, STILE_REPARTO } from '../lib/ruoli'
import type { Giocatore, RuoloMantra, SlotModulo } from '../lib/tipi'

interface Props {
  slot: SlotModulo
  giocatore: Giocatore | null
  copribile: boolean
  evidenziato: boolean
  onTap: (slot: SlotModulo) => void
}

/** Cognome troncato: sul campetto lo spazio è pochissimo. */
function etichettaGiocatore(nome: string): string {
  const parti = nome.trim().split(/\s+/)
  const cognome = parti.length > 1 ? parti[parti.length - 1] : parti[0]
  return cognome.length > 9 ? `${cognome.slice(0, 8)}.` : cognome
}

/** Il ruolo con cui il giocatore occupa lo slot (il primo compatibile). */
function ruoloOccupazione(g: Giocatore, slot: SlotModulo): RuoloMantra {
  return g.ruoli.find((r) => slot.ruoliAmmessi.includes(r)) ?? g.ruoli[0]
}

export function SlotCampo({ slot, giocatore, copribile, evidenziato, onTap }: Props) {
  const stile = giocatore
    ? STILE_REPARTO[REPARTO_DI[ruoloOccupazione(giocatore, slot)]]
    : null

  return (
    <button
      type="button"
      onClick={() => onTap(slot)}
      style={{ left: `${slot.x}%`, top: `${100 - slot.y}%` }}
      className={`absolute flex w-[19%] min-w-[52px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 rounded-lg px-0.5 py-1 transition-transform active:scale-95 ${
        evidenziato ? 'ring-2 ring-white' : ''
      }`}
    >
      {giocatore ? (
        <>
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-[10px] font-black shadow-md ${stile!.pieno}`}
          >
            {ruoloOccupazione(giocatore, slot)}
          </span>
          <span className="max-w-full truncate rounded bg-black/55 px-1 text-[10px] font-semibold leading-tight text-white">
            {etichettaGiocatore(giocatore.nome)}
          </span>
        </>
      ) : (
        <>
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-dashed ${
              copribile
                ? 'border-white/70 bg-white/15 text-white/90'
                : 'border-rose-400 bg-rose-500/25 text-rose-100'
            }`}
          >
            <Plus size={16} />
          </span>
          <span
            className={`max-w-full truncate rounded px-1 text-[10px] font-bold leading-tight ${
              copribile ? 'bg-black/45 text-white/90' : 'bg-rose-600/80 text-white'
            }`}
          >
            {slot.etichetta}
          </span>
        </>
      )}
    </button>
  )
}
