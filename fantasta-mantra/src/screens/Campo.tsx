import { useMemo, useState } from 'react'
import { Eraser, Wand2, X } from 'lucide-react'
import { Campo as Campetto } from '../components/Campo'
import { Panchina } from '../components/Panchina'
import { SelettoreModulo } from '../components/SelettoreModulo'
import { ChipRuolo } from '../components/ChipRuolo'
import { compatibile, riepilogoScoperti, slotCopribile } from '../lib/matching'
import { getModulo } from '../lib/moduli'
import type { Giocatore, SlotModulo } from '../lib/tipi'
import { useClassificaModuli } from '../hooks/useCalcoli'
import { useAstaStore } from '../store/useAstaStore'
import { useUiStore } from '../store/useUiStore'

export function Campo() {
  const rosa = useAstaStore((s) => s.rosa)
  const moduloAttivo = useAstaStore((s) => s.moduloAttivo)
  const schieramento = useAstaStore((s) => s.schieramento)
  const cambiaModulo = useAstaStore((s) => s.cambiaModulo)
  const assegnaSlot = useAstaStore((s) => s.assegnaSlot)
  const schieraAutomaticamente = useAstaStore((s) => s.schieraAutomaticamente)
  const svuotaCampo = useAstaStore((s) => s.svuotaCampo)
  const mostraToast = useUiStore((s) => s.mostraToast)

  const classifica = useClassificaModuli()
  const modulo = useMemo(() => getModulo(moduloAttivo), [moduloAttivo])

  const [slotInAttesa, setSlotInAttesa] = useState<SlotModulo | null>(null)
  const [menuSlot, setMenuSlot] = useState<SlotModulo | null>(null)

  const perId = useMemo(() => new Map(rosa.map((g) => [g.id, g])), [rosa])

  const idSchierati = useMemo(() => {
    const set = new Set<string>()
    for (const s of modulo.slot) {
      const gid = schieramento[s.id]
      if (gid && perId.has(gid)) set.add(gid)
    }
    return set
  }, [modulo, schieramento, perId])

  const inPanchina = useMemo(
    () => rosa.filter((g) => !idSchierati.has(g.id)),
    [rosa, idSchierati],
  )

  const copribili = useMemo(() => {
    const set = new Set<string>()
    for (const s of modulo.slot) if (slotCopribile(rosa, s)) set.add(s.id)
    return set
  }, [modulo, rosa])

  const slotOccupati = modulo.slot.filter((s) => {
    const gid = schieramento[s.id]
    return Boolean(gid && perId.has(gid))
  }).length
  const scoperti = modulo.slot.filter((s) => {
    const gid = schieramento[s.id]
    return !gid || !perId.has(gid)
  })

  const cambia = (id: string) => {
    const { inPanchina: spostati } = cambiaModulo(id)
    setSlotInAttesa(null)
    if (spostati.length > 0) {
      const elenco = spostati
        .slice(0, 3)
        .map((g) => `${g.nome} (${g.ruoli.join('/')})`)
        .join(', ')
      mostraToast({
        testo: `${spostati.length} ${spostati.length === 1 ? 'giocatore spostato' : 'giocatori spostati'} in panchina: ${elenco}${spostati.length > 3 ? '…' : ''}`,
        tono: 'avviso',
        durata: 6000,
      })
    }
  }

  const tapSlot = (slot: SlotModulo) => {
    const gid = schieramento[slot.id]
    if (gid && perId.has(gid)) {
      setMenuSlot(slot)
      return
    }
    setSlotInAttesa((prec) => (prec?.id === slot.id ? null : slot))
  }

  const tapPanchina = (g: Giocatore) => {
    if (!slotInAttesa) return
    if (!compatibile(g, slotInAttesa)) {
      mostraToast({
        testo: `${g.nome} non può occupare lo slot ${slotInAttesa.etichetta}`,
        tono: 'errore',
      })
      return
    }
    assegnaSlot(slotInAttesa.id, g.id)
    setSlotInAttesa(null)
  }

  const candidati = slotInAttesa
    ? inPanchina.filter((g) => compatibile(g, slotInAttesa))
    : []

  return (
    // Altezza calcolata perché campetto, azioni e panchina stiano in una
    // sola schermata senza scroll (§8.5).
    <div
      className="flex flex-col gap-2"
      style={{
        height:
          'calc(100dvh - var(--sa-top) - var(--sa-bottom) - 44px - 12px - var(--tabbar-h) - 24px)',
      }}
    >
      <SelettoreModulo classifica={classifica} attivo={moduloAttivo} onSeleziona={cambia} />

      <div className="min-h-0 flex-1">
        <Campetto
          modulo={modulo}
          schieramento={schieramento}
          rosa={rosa}
          copribili={copribili}
          slotEvidenziato={slotInAttesa?.id ?? null}
          onTapSlot={tapSlot}
        />
      </div>

      <div className="flex items-center gap-2">
        <span className="tnum flex-1 text-xs font-bold text-slate-800 dark:text-slate-100">
          {slotOccupati}/11 slot coperti
          {scoperti.length > 0 && (
            <span className="ml-1 font-normal text-slate-500 dark:text-slate-400">
              — ti manca: {riepilogoScoperti(scoperti)}
            </span>
          )}
        </span>
      </div>

      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={() => {
            schieraAutomaticamente()
            setSlotInAttesa(null)
            mostraToast({ testo: 'Formazione ottimale applicata', tono: 'ok' })
          }}
          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-sm font-bold text-white active:bg-emerald-700"
        >
          <Wand2 size={18} /> Schiera automaticamente
        </button>
        <button
          type="button"
          onClick={() => {
            svuotaCampo()
            setSlotInAttesa(null)
          }}
          className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 active:bg-slate-100 dark:bg-app-card dark:text-slate-200 dark:ring-app-border"
        >
          <Eraser size={18} /> Svuota
        </button>
      </div>

      <div className="shrink-0">
        <div className="flex items-baseline justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Panchina · {inPanchina.length}
          </h3>
          {slotInAttesa && (
            <button
              type="button"
              onClick={() => setSlotInAttesa(null)}
              className="flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400"
            >
              Scegli chi mettere in {slotInAttesa.etichetta}
              <X size={13} />
            </button>
          )}
        </div>
        <Panchina
          giocatori={slotInAttesa ? candidati : inPanchina}
          slotInAttesa={slotInAttesa}
          onTap={slotInAttesa ? tapPanchina : () => undefined}
        />
        {slotInAttesa && candidati.length === 0 && (
          <p className="py-2 text-center text-xs text-rose-500">
            Nessun giocatore disponibile per lo slot {slotInAttesa.etichetta}: è quello che ti
            serve comprare.
          </p>
        )}
      </div>

      {/* Menu di uno slot occupato */}
      {menuSlot && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          <button
            type="button"
            aria-label="Chiudi"
            onClick={() => setMenuSlot(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div
            className="relative rounded-t-2xl bg-slate-50 p-4 dark:bg-app-bg"
            style={{
              animation: 'sheet-up .18s ease-out',
              paddingBottom: 'calc(var(--sa-bottom) + 16px)',
            }}
          >
            <p className="mb-3 flex items-center justify-center gap-2 text-center font-bold text-slate-900 dark:text-white">
              {perId.get(schieramento[menuSlot.id]!)?.nome}
              <ChipRuolo ruolo={menuSlot.ruoliAmmessi[0]} variante="pieno" />
            </p>
            <button
              type="button"
              onClick={() => {
                setSlotInAttesa(menuSlot)
                assegnaSlot(menuSlot.id, null)
                setMenuSlot(null)
              }}
              className="mb-2 flex h-14 w-full items-center justify-center rounded-xl bg-white text-base font-semibold text-slate-800 ring-1 ring-slate-200 dark:bg-app-card dark:text-slate-100 dark:ring-app-border"
            >
              Sostituisci
            </button>
            <button
              type="button"
              onClick={() => {
                assegnaSlot(menuSlot.id, null)
                setMenuSlot(null)
              }}
              className="mb-2 flex h-14 w-full items-center justify-center rounded-xl bg-white text-base font-semibold text-slate-800 ring-1 ring-slate-200 dark:bg-app-card dark:text-slate-100 dark:ring-app-border"
            >
              Libera lo slot
            </button>
            <button
              type="button"
              onClick={() => setMenuSlot(null)}
              className="flex h-12 w-full items-center justify-center rounded-xl text-base font-semibold text-slate-500"
            >
              Annulla
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
