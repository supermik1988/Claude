import type { Giocatore, Modulo, SlotModulo } from '../lib/tipi'
import { SlotCampo } from './SlotCampo'

interface Props {
  modulo: Modulo
  schieramento: Record<string, string | null>
  rosa: Giocatore[]
  copribili: Set<string>
  slotEvidenziato: string | null
  onTapSlot: (slot: SlotModulo) => void
}

/** Il campetto: proporzioni 2:3, righe in SVG, slot posizionati in percentuale. */
export function Campo({
  modulo,
  schieramento,
  rosa,
  copribili,
  slotEvidenziato,
  onTapSlot,
}: Props) {
  const perId = new Map(rosa.map((g) => [g.id, g]))

  return (
    <div className="relative mx-auto aspect-[2/3] h-full max-h-full w-auto max-w-full overflow-hidden rounded-xl bg-gradient-to-b from-emerald-700 to-emerald-800 shadow-lg ring-1 ring-emerald-900/40">
      {/* Righe di gioco */}
      <svg
        viewBox="0 0 100 150"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <g fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="0.6">
          <rect x="3" y="3" width="94" height="144" />
          <line x1="3" y1="75" x2="97" y2="75" />
          <circle cx="50" cy="75" r="14" />
          {/* Area di rigore e area piccola: in basso la propria porta */}
          <rect x="24" y="3" width="52" height="20" />
          <rect x="38" y="3" width="24" height="8" />
          <rect x="24" y="127" width="52" height="20" />
          <rect x="38" y="139" width="24" height="8" />
        </g>
        <g fill="rgba(255,255,255,0.22)">
          <circle cx="50" cy="75" r="1.2" />
        </g>
      </svg>

      {/* Fasce alternate, per dare profondità */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.06]">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className={i % 2 === 0 ? 'h-[16.66%] bg-white' : 'h-[16.66%]'}
          />
        ))}
      </div>

      {modulo.slot.map((slot) => {
        const gid = schieramento[slot.id] ?? null
        return (
          <SlotCampo
            key={slot.id}
            slot={slot}
            giocatore={gid ? (perId.get(gid) ?? null) : null}
            copribile={copribili.has(slot.id)}
            evidenziato={slotEvidenziato === slot.id}
            onTap={onTapSlot}
          />
        )
      })}
    </div>
  )
}
