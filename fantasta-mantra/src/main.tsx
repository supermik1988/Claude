import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Dark mode guidata dal sistema: in sala d'asta serale è la condizione d'uso
// più probabile. La classe è su <html> perché Tailwind ci aggancia la variante.
const mq = window.matchMedia('(prefers-color-scheme: dark)')
const applicaTema = (scuro: boolean) => {
  document.documentElement.classList.toggle('dark', scuro)
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', scuro ? '#0b1220' : '#f1f5f9')
}
applicaTema(mq.matches)
mq.addEventListener('change', (e) => applicaTema(e.matches))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
