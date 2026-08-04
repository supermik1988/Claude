import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { assicuraMetaMobile } from './metaMobile.ts'

assicuraMetaMobile()

// Dark mode guidata dal sistema: in sala d'asta serale è la condizione d'uso
// più probabile. La classe è su <html> perché Tailwind ci aggancia la variante.
// Un eventuale `data-theme` sull'elemento radice ha la precedenza: è così che
// un contenitore esterno (o un interruttore chiaro/scuro) impone il tema.
const radice = document.documentElement
const mq = window.matchMedia('(prefers-color-scheme: dark)')

const applicaTema = () => {
  const imposto = radice.dataset.theme
  const scuro = imposto === 'dark' || (imposto !== 'light' && mq.matches)
  radice.classList.toggle('dark', scuro)
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', scuro ? '#0b1220' : '#f1f5f9')
}

applicaTema()
mq.addEventListener('change', applicaTema)
new MutationObserver(applicaTema).observe(radice, {
  attributes: true,
  attributeFilter: ['data-theme'],
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
