import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

/**
 * Build alternativa: un unico file HTML autonomo, con CSS, JS e listone
 * incorporati. Serve a distribuire l'app senza un server (apertura da un
 * host che accetta solo pagine autoconsistenti, oppure salvataggio locale).
 *
 *   npx vite build --config vite.config.single.ts
 *
 * Rispetto alla build normale manca il service worker, quindi il
 * funzionamento offline dipende dalla cache del browser anziché essere
 * garantito: per l'uso in sala d'asta resta preferibile la PWA installata.
 */
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  build: {
    outDir: 'dist-single',
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    reportCompressedSize: false,
  },
})
