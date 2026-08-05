import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Delete, TriangleAlert, X } from 'lucide-react'
import {
  aggregati,
  fmtCr,
  repartiSelezionabili,
  statiReparto,
  validaAcquisto,
  type EsitoPareggio,
} from '../lib/calcoli'
import { moduliMigliorati } from '../lib/matching'
import { COLORE_REPARTO, REPARTI, REPARTO_DI, RUOLI_PER_REPARTO } from '../lib/ruoli'
import type { Reparto, RuoloMantra, VoceListone } from '../lib/tipi'
import { ChipRuoloToggle } from './ChipRuolo'
import { AutocompleteGiocatore } from './AutocompleteGiocatore'
import { useAstaStore } from '../store/useAstaStore'
import { useUiStore } from '../store/useUiStore'

interface Props {
  aperto: boolean
  onChiudi: () => void
  /** id del giocatore da modificare; assente = nuovo acquisto */
  idModifica?: string | null
}

/** Sigle brevi: la colonna a sinistra dei chip è stretta. */
const SIGLA_REPARTO: Record<Reparto, string> = {
  Porta: 'POR',
  Difesa: 'DIF',
  Centrocampo: 'CEN',
  Attacco: 'ATT',
}

// 'Canc' e non 'C': accanto ai chip dei ruoli una C isolata si confonde
// col centrocampista.
const TASTI = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Canc', '0', '⌫']

export function SheetAcquisto({ aperto, onChiudi, idModifica }: Props) {
  const rosa = useAstaStore((s) => s.rosa)
  const piano = useAstaStore((s) => s.piano)
  const config = useAstaStore((s) => s.config)
  const aggiungiGiocatore = useAstaStore((s) => s.aggiungiGiocatore)
  const modificaGiocatore = useAstaStore((s) => s.modificaGiocatore)
  const annullaUltimo = useAstaStore((s) => s.annullaUltimo)
  const mostraToast = useUiStore((s) => s.mostraToast)

  const [nome, setNome] = useState('')
  const [squadra, setSquadra] = useState('')
  const [ruoli, setRuoli] = useState<RuoloMantra[]>([])
  const [repartoAddebito, setRepartoAddebito] = useState<Reparto | null>(null)
  const [prezzoTesto, setPrezzoTesto] = useState('')
  const [quotaRif, setQuotaRif] = useState<number | null>(null)
  const [confermaDuplicato, setConfermaDuplicato] = useState(false)

  const refNome = useRef<HTMLInputElement>(null)
  const refPrezzo = useRef<HTMLInputElement>(null)

  const inModifica = Boolean(idModifica)

  // Precarica i dati quando si apre in modifica, azzera quando si apre nuovo.
  useEffect(() => {
    if (!aperto) return
    setConfermaDuplicato(false)
    const g = idModifica ? rosa.find((x) => x.id === idModifica) : undefined
    if (g) {
      setNome(g.nome)
      setSquadra(g.squadraSerieA ?? '')
      setRuoli(g.ruoli)
      setRepartoAddebito(g.repartoAddebito)
      setPrezzoTesto(String(g.prezzo))
      setQuotaRif(null)
    } else {
      setNome('')
      setSquadra('')
      setRuoli([])
      setRepartoAddebito(null)
      setPrezzoTesto('')
      setQuotaRif(null)
      window.setTimeout(() => refNome.current?.focus(), 80)
    }
    // rosa esclusa di proposito: serve solo il valore al momento dell'apertura.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aperto, idModifica])

  const rosaBase = useMemo(
    () => (idModifica ? rosa.filter((g) => g.id !== idModifica) : rosa),
    [rosa, idModifica],
  )
  const agg = useMemo(() => aggregati(rosaBase, config), [rosaBase, config])

  const prezzo = prezzoTesto === '' ? null : Number(prezzoTesto)

  const esito = useMemo(
    () =>
      validaAcquisto(
        { nome, ruoli, repartoAddebito, prezzo, idModifica: idModifica ?? undefined },
        rosa,
        piano,
        config,
      ),
    [nome, ruoli, repartoAddebito, prezzo, idModifica, rosa, piano, config],
  )

  const porBloccato = agg.slotPortieriLiberi <= 0 && !ruoli.includes('Por')
  const rosaPiena = agg.nGiocatori >= config.rosaMax

  // Un C;T tocca due reparti: la scelta dell'addebito la fa l'utente.
  const repartiAmmessi = useMemo(() => repartiSelezionabili(ruoli), [ruoli])
  const stati = useMemo(
    () => statiReparto(rosaBase, piano, config),
    [rosaBase, piano, config],
  )

  const copertura = useMemo(
    () => (ruoli.length > 0 ? moduliMigliorati(rosaBase, ruoli) : 0),
    [rosaBase, ruoli],
  )

  const toggleRuolo = (r: RuoloMantra) => {
    setRuoli((prec) => {
      const nuovi = prec.includes(r) ? prec.filter((x) => x !== r) : [...prec, r]
      setRepartoAddebito((att) => {
        if (nuovi.length === 0) return null
        const ammessi = repartiSelezionabili(nuovi)
        // Se la scelta dell'utente è ancora possibile non gliela si cambia
        // sotto le dita; altrimenti si propone il reparto del primo ruolo.
        if (att && ammessi.includes(att)) return att
        return REPARTO_DI[nuovi[0]]
      })
      return nuovi
    })
    setConfermaDuplicato(false)
  }

  const daListone = (v: VoceListone) => {
    setNome(v.nome)
    setSquadra(v.squadra ?? '')
    setRuoli(v.ruoli)
    setRepartoAddebito(v.ruoli.length > 0 ? REPARTO_DI[v.ruoli[0]] : null)
    setQuotaRif(v.quotaMantra ?? null)
    // Dal nome direttamente al prezzo: tre gesti in tutto.
    window.setTimeout(() => refPrezzo.current?.focus(), 60)
  }

  const premiTasto = (t: string) => {
    setConfermaDuplicato(false)
    if (t === 'Canc') return setPrezzoTesto('')
    if (t === '⌫') return setPrezzoTesto((p) => p.slice(0, -1))
    setPrezzoTesto((p) => {
      const nuovo = (p + t).replace(/^0+/, '')
      return nuovo.length > 4 ? p : nuovo
    })
  }

  const duplicato = esito.avvisi.some((a) => a.includes('già un giocatore'))

  // Finché il form è vuoto non ha senso urlare "inserisci nome/ruolo/prezzo":
  // si mostrano solo gli errori che l'utente non può risolvere digitando.
  const erroriDaMostrare = esito.errori.filter(
    (e) => !e.startsWith('Inserisci') && !e.startsWith('Seleziona'),
  )

  /**
   * Il riequilibrio riscrive il piano dell'utente: va sempre dichiarato,
   * mai fatto di nascosto.
   */
  const avvisaRiequilibrio = (esito: EsitoPareggio | null) => {
    if (!esito || esito.movimenti.length === 0) return
    const descrizione = esito.movimenti
      .map((m) => `${m.delta > 0 ? '+' : ''}${m.delta} ${m.reparto.toLowerCase()}`)
      .join(', ')
    mostraToast({
      testo:
        esito.nonSistemati > 0
          ? `Budget riequilibrato (${descrizione}), ma restano ${esito.nonSistemati} crediti scoperti.`
          : `Budget riequilibrato: ${descrizione}`,
      tono: esito.nonSistemati > 0 ? 'avviso' : 'ok',
      durata: 6000,
    })
  }

  const salva = () => {
    if (!esito.valido || prezzo === null || !repartoAddebito) return
    if (duplicato && !confermaDuplicato) {
      setConfermaDuplicato(true)
      return
    }
    const dati = {
      nome,
      squadraSerieA: squadra,
      ruoli,
      repartoAddebito,
      prezzo,
    }
    if (idModifica) {
      const riequilibrio = modificaGiocatore(idModifica, dati)
      mostraToast({ testo: `${nome} aggiornato`, tono: 'ok' })
      avvisaRiequilibrio(riequilibrio)
    } else {
      const esito = aggiungiGiocatore(dati)
      navigator.vibrate?.(20)
      mostraToast({
        testo: `${nome} — ${fmtCr(prezzo)} cr`,
        tono: 'ok',
        azione: 'Annulla',
        durata: 15000,
        onAzione: () => {
          const rimosso = annullaUltimo()
          if (rimosso) mostraToast({ testo: `${rimosso.nome} rimosso`, tono: 'avviso' })
        },
      })
      avvisaRiequilibrio(esito.riequilibrio)
    }
    onChiudi()
  }

  if (!aperto) return null

  const residuiDopo = agg.creditiResidui - (prezzo ?? 0)
  const slotDopo = Math.max(0, agg.slotDisponibili - 1)

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <button
        type="button"
        aria-label="Chiudi"
        onClick={onChiudi}
        className="absolute inset-0 bg-black/50"
        style={{ animation: 'fade-in .15s ease-out' }}
      />

      <div
        className="relative max-h-[92vh] overflow-y-auto overscroll-contain rounded-t-2xl bg-slate-50 shadow-2xl dark:bg-app-bg"
        style={{
          animation: 'sheet-up .2s ease-out',
          paddingBottom: 'calc(var(--sa-bottom) + 12px)',
        }}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur dark:border-app-border dark:bg-app-bg/95">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {inModifica ? 'Modifica acquisto' : 'Nuovo acquisto'}
          </h2>
          <button
            type="button"
            onClick={onChiudi}
            className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 active:bg-slate-200 dark:active:bg-app-card"
          >
            <X size={22} />
          </button>
        </div>

        {rosaPiena && !inModifica && (
          <p className="mx-4 mt-3 rounded-xl bg-rose-500/15 px-3 py-2 text-sm font-semibold text-rose-600 ring-1 ring-rose-500/40 dark:text-rose-300">
            Rosa completa: hai già {config.rosaMax} giocatori.
          </p>
        )}

        <div className="space-y-4 p-4">
          {/* 1. Nome */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Giocatore
            </label>
            <AutocompleteGiocatore
              valore={nome}
              onChange={(v) => {
                setNome(v)
                setQuotaRif(null)
                setConfermaDuplicato(false)
              }}
              onSeleziona={daListone}
              inputRef={refNome}
            />
          </div>

          {/* 2. Ruoli */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Ruoli Mantra
            </label>
            <div className="space-y-1.5">
              {REPARTI.map((reparto) => (
                <div key={reparto} className="flex items-center gap-1.5">
                  <span className="w-9 shrink-0 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    {SIGLA_REPARTO[reparto]}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {RUOLI_PER_REPARTO[reparto].map((r) => (
                      <ChipRuoloToggle
                        key={r}
                        ruolo={r}
                        attivo={ruoli.includes(r)}
                        disabilitato={r === 'Por' && porBloccato}
                        onToggle={toggleRuolo}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
            {porBloccato && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Hai già {config.portieriMax} portieri: il ruolo Por è disattivato.
              </p>
            )}
            {ruoli.length > 0 && copertura > 0 && (
              <p className="mt-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                Copre uno slot scoperto in {copertura}{' '}
                {copertura === 1 ? 'modulo' : 'moduli'}
              </p>
            )}
            {ruoli.length > 0 && copertura === 0 && (
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Ruolo già coperto in tutti i moduli
              </p>
            )}
          </div>

          {/* 3. Reparto di addebito: si chiede solo quando c'è una scelta */}
          {repartiAmmessi.length > 1 && (
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Da quale budget scalo i crediti?
              </label>
              <div className="flex gap-1.5 rounded-xl bg-slate-200 p-1 dark:bg-app-card">
                {repartiAmmessi.map((rep) => {
                  const st = stati[rep]
                  const scelto = repartoAddebito === rep
                  return (
                    <button
                      key={rep}
                      type="button"
                      onClick={() => setRepartoAddebito(rep)}
                      className={`h-12 flex-1 rounded-lg px-1 text-sm font-bold transition-colors ${
                        scelto
                          ? 'bg-white shadow dark:bg-app-card2'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <span className={scelto ? COLORE_REPARTO[rep].testo : undefined}>
                        {rep}
                      </span>
                      <span className="tnum block text-[10px] font-semibold opacity-70">
                        {fmtCr(st.residuo)} cr
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* 4. Prezzo */}
          <div>
            <div className="mb-1 flex items-baseline justify-between">
              <label className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Prezzo
              </label>
              <span className="tnum text-[11px] text-slate-500 dark:text-slate-400">
                {quotaRif !== null && `Qt. Mantra: ${quotaRif} · `}
                max {fmtCr(esito.offertaMax)}
              </span>
            </div>
            <input
              ref={refPrezzo}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={prezzoTesto}
              onChange={(e) => {
                setPrezzoTesto(e.target.value.replace(/\D/g, '').slice(0, 4))
                setConfermaDuplicato(false)
              }}
              placeholder="0"
              className="tnum h-16 w-full rounded-xl border border-slate-300 bg-white text-center text-4xl font-black text-slate-900 outline-none focus:border-emerald-500 dark:border-app-border dark:bg-app-card2 dark:text-white"
            />

            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {TASTI.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => premiTasto(t)}
                  className={`flex h-12 items-center justify-center rounded-xl bg-white font-bold text-slate-800 shadow-sm ring-1 ring-slate-200 active:scale-95 active:bg-slate-100 dark:bg-app-card dark:text-slate-100 dark:ring-app-border ${
                    t === 'Canc' ? 'text-sm' : 'text-xl'
                  }`}
                >
                  {t === '⌫' ? <Delete size={20} /> : t}
                </button>
              ))}
            </div>

            {prezzo !== null && prezzo > 0 && (
              <p className="tnum mt-2 text-sm text-slate-600 dark:text-slate-300">
                Dopo questo acquisto ti resteranno{' '}
                <b className={residuiDopo < 0 ? 'text-rose-500' : ''}>{fmtCr(residuiDopo)}</b>{' '}
                crediti e <b>{slotDopo}</b> slot
              </p>
            )}
          </div>

          {/* 5. Squadra */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Squadra di Serie A (facoltativa)
            </label>
            <input
              type="text"
              value={squadra}
              onChange={(e) => setSquadra(e.target.value)}
              placeholder="Es. Inter"
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 outline-none focus:border-emerald-500 dark:border-app-border dark:bg-app-card2 dark:text-white"
            />
          </div>

          {/* Messaggi */}
          {erroriDaMostrare.length > 0 && (
            <ul className="space-y-1">
              {erroriDaMostrare.map((e) => (
                <li
                  key={e}
                  className="flex items-start gap-2 rounded-xl bg-rose-500/15 px-3 py-2 text-sm font-medium text-rose-600 ring-1 ring-rose-500/30 dark:text-rose-300"
                >
                  <TriangleAlert size={16} className="mt-0.5 shrink-0" />
                  {e}
                </li>
              ))}
            </ul>
          )}
          {esito.avvisi.length > 0 && (
            <ul className="space-y-1">
              {esito.avvisi.map((a) => (
                <li
                  key={a}
                  className="rounded-xl bg-amber-400/15 px-3 py-2 text-sm text-amber-700 ring-1 ring-amber-400/40 dark:text-amber-300"
                >
                  {a}
                </li>
              ))}
            </ul>
          )}
          {confermaDuplicato && (
            <p className="rounded-xl bg-amber-400/25 px-3 py-2 text-sm font-semibold text-amber-800 dark:text-amber-200">
              Tocca di nuovo «Conferma» per salvarlo comunque.
            </p>
          )}
        </div>

        <div className="sticky bottom-0 border-t border-slate-200 bg-slate-50/95 p-3 backdrop-blur dark:border-app-border dark:bg-app-bg/95">
          <button
            type="button"
            onClick={salva}
            disabled={!esito.valido}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-lg font-bold text-white shadow-lg transition-colors active:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-app-card dark:disabled:text-slate-500"
          >
            <Check size={22} />
            {confermaDuplicato ? 'Conferma' : inModifica ? 'Salva modifiche' : 'Aggiungi in rosa'}
          </button>
        </div>
      </div>
    </div>
  )
}
