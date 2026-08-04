import { fmt1, fmtCr } from '../lib/calcoli'
import { useAggregati, useOfferte } from '../hooks/useCalcoli'
import { useAstaStore } from '../store/useAstaStore'

interface ContatoreProps {
  etichetta: string
  valore: string
  sotto: string
  tono?: 'neutro' | 'allerta' | 'completo'
}

function Contatore({ etichetta, valore, sotto, tono = 'neutro' }: ContatoreProps) {
  const colore =
    tono === 'allerta'
      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 ring-rose-500/40'
      : tono === 'completo'
        ? 'bg-slate-500/10 text-slate-500 dark:text-slate-400 ring-slate-400/30'
        : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-emerald-500/30'
  return (
    <div className={`flex-1 rounded-xl px-2 py-2 text-center ring-1 ${colore}`}>
      <div className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
        {etichetta}
      </div>
      <div className="tnum text-lg font-bold leading-tight">{valore}</div>
      <div className="text-[10px] leading-tight opacity-70">{sotto}</div>
    </div>
  )
}

export function CardCrediti() {
  const config = useAstaStore((s) => s.config)
  const agg = useAggregati()
  const offerte = useOfferte()

  const portieriOk = agg.portieriMancanti === 0
  const movimentoOk = agg.movimentoMancanti === 0

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-app-card dark:ring-app-border">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Crediti residui
          </div>
          <div
            className={`tnum text-5xl font-black leading-none ${
              agg.creditiResidui < 0 ? 'text-rose-500' : 'text-slate-900 dark:text-white'
            }`}
          >
            {fmtCr(agg.creditiResidui)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            spesi {fmtCr(agg.creditiSpesi)} di {fmtCr(config.creditiTotali)}
          </div>
        </div>

        <div className="shrink-0 rounded-xl bg-emerald-500/12 px-3 py-2 text-right ring-1 ring-emerald-500/40">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            Offerta max
          </div>
          <div className="tnum text-4xl font-black leading-none text-emerald-600 dark:text-emerald-400">
            {fmtCr(offerte.movimento)}
          </div>
          {offerte.portiere !== offerte.movimento && (
            <div className="tnum text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
              su un portiere: {fmtCr(offerte.portiere)}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <Contatore
          etichetta="Rosa"
          valore={`${agg.nGiocatori} / ${config.rosaMin}`}
          sotto={`${agg.slotDisponibili} slot liberi`}
          tono={agg.slotDisponibili === 0 ? 'completo' : 'neutro'}
        />
        <Contatore
          etichetta="Portieri"
          valore={`${agg.nPortieri} / ${config.portieriMin}`}
          sotto={
            agg.slotPortieriLiberi === 0
              ? 'completo'
              : portieriOk
                ? `+${agg.slotPortieriLiberi} possibili`
                : `ne mancano ${agg.portieriMancanti}`
          }
          tono={agg.slotPortieriLiberi === 0 ? 'completo' : portieriOk ? 'neutro' : 'allerta'}
        />
        <Contatore
          etichetta="Movimento"
          valore={`${agg.nMovimento} / ${config.movimentoMin}`}
          sotto={
            agg.slotMovimentoLiberi === 0
              ? 'completo'
              : movimentoOk
                ? `+${agg.slotMovimentoLiberi} possibili`
                : `ne mancano ${agg.movimentoMancanti}`
          }
          tono={agg.slotMovimentoLiberi === 0 ? 'completo' : movimentoOk ? 'neutro' : 'allerta'}
        />
        <Contatore
          etichetta="Media"
          valore={fmt1(agg.prezzoMedioSostenibile)}
          sotto="cr/slot"
          tono="neutro"
        />
      </div>
    </section>
  )
}
