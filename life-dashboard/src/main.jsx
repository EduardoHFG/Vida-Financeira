import React from 'react'
import ReactDOM from 'react-dom/client'
import { LazyMotion, MotionConfig, domMax } from 'motion/react'
import '@fontsource-variable/figtree' // fonte hospedada no próprio site (sem Google Fonts)
import App from './App.jsx'
import { initAuth } from './lib/cloudSync'
import { watchInstall } from './lib/install'
import './index.css'

// Necessário para mostrar notificações (principalmente no celular).
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
// Instalado como app: pede ao navegador para não apagar os dados daqui quando faltar espaço.
if (window.matchMedia('(display-mode: standalone)').matches) navigator.storage?.persist?.().catch(() => {})

watchInstall()
initAuth()

// Ponto de entrada.
// - LazyMotion carrega só os recursos de animação usados (listas que entram e saem).
// - reducedMotion="user" desliga essas animações para quem pediu menos movimento no sistema.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </LazyMotion>
  </React.StrictMode>,
)
