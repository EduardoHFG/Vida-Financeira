import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { initAuth } from './lib/cloudSync'
import './index.css'

// Ponto de entrada: monta o componente <App /> dentro de <div id="root">.
// Necessário para mostrar notificações (principalmente no celular).
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})

initAuth()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
