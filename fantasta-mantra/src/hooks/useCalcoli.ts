import { useMemo } from 'react'
import { aggregati, offertaMassima, statiReparto } from '../lib/calcoli'
import { classificaModuli } from '../lib/matching'
import { listoneAttivo, useListoneStore } from '../store/useListoneStore'
import { useAstaStore } from '../store/useAstaStore'

/** Aggregati globali della rosa corrente, ricalcolati solo quando serve. */
export function useAggregati() {
  const rosa = useAstaStore((s) => s.rosa)
  const config = useAstaStore((s) => s.config)
  return useMemo(() => aggregati(rosa, config), [rosa, config])
}

export function useOfferte() {
  const agg = useAggregati()
  return useMemo(
    () => ({
      movimento: offertaMassima(agg, 'movimento'),
      portiere: offertaMassima(agg, 'portiere'),
    }),
    [agg],
  )
}

export function useStatiReparto() {
  const rosa = useAstaStore((s) => s.rosa)
  const piano = useAstaStore((s) => s.piano)
  const config = useAstaStore((s) => s.config)
  return useMemo(() => statiReparto(rosa, piano, config), [rosa, piano, config])
}

export function useClassificaModuli() {
  const rosa = useAstaStore((s) => s.rosa)
  return useMemo(() => classificaModuli(rosa), [rosa])
}

export function useListone() {
  const importato = useListoneStore((s) => s.importato)
  return useMemo(() => listoneAttivo(importato), [importato])
}
