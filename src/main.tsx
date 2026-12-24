import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { BRAND_CONFIG } from './config/brand'
import './index.css'

// As cores de marca vivem só em BRAND_CONFIG; o CSS consome estas variáveis.
const root = document.documentElement
root.style.setProperty('--accent-a', BRAND_CONFIG.accentA)
root.style.setProperty('--accent-b', BRAND_CONFIG.accentB)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
