/**
 * Inserisce a runtime i meta tag necessari all'aggiunta in schermata Home.
 *
 * Nella build normale sono già in index.html e questa funzione non fa nulla.
 * Serve alla build a file singolo, dove la pagina viene incapsulata da un host
 * che controlla lui l'`<head>`: senza questi tag iOS aprirebbe l'icona dentro
 * Safari con tutte le barre, invece che a tutto schermo.
 */
import { ICONA_DATA_URI } from './iconaIncorporata'

export function assicuraMetaMobile(): void {
  const meta = (name: string, content: string) => {
    if (document.querySelector(`meta[name="${name}"]`)) return
    const el = document.createElement('meta')
    el.name = name
    el.content = content
    document.head.appendChild(el)
  }

  const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
  const contenutoViewport =
    'width=device-width, initial-scale=1.0, maximum-scale=1.0, viewport-fit=cover'
  if (viewport) viewport.content = contenutoViewport
  else meta('viewport', contenutoViewport)

  meta('theme-color', '#0b1220')
  meta('mobile-web-app-capable', 'yes')
  meta('apple-mobile-web-app-capable', 'yes')
  meta('apple-mobile-web-app-status-bar-style', 'black-translucent')
  meta('apple-mobile-web-app-title', 'Fantasta')

  if (!document.title) document.title = 'Fantasta Mantra'

  if (!document.querySelector('link[rel="apple-touch-icon"]')) {
    const icona = document.createElement('link')
    icona.rel = 'apple-touch-icon'
    icona.href = ICONA_DATA_URI
    document.head.appendChild(icona)
  }

  if (!document.querySelector('link[rel="manifest"]')) {
    const manifest = {
      name: 'Fantasta Mantra',
      short_name: 'Fantasta',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#0b1220',
      theme_color: '#0b1220',
      lang: 'it',
      start_url: location.pathname + location.search,
      icons: [{ src: ICONA_DATA_URI, sizes: '192x192', type: 'image/png' }],
    }
    const link = document.createElement('link')
    link.rel = 'manifest'
    link.href = `data:application/manifest+json,${encodeURIComponent(JSON.stringify(manifest))}`
    document.head.appendChild(link)
  }
}
