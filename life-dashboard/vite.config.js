import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Os cabeçalhos de segurança ficam em vercel.json (fonte única).
// O `vite preview` usa os mesmos, para testar a CSP localmente antes de publicar.
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'))
const securityHeaders = Object.fromEntries(vercel.headers[0].headers.map(({ key, value }) => [key, value]))

// Configuração do Vite: o plugin do React habilita JSX e Fast Refresh (hot reload).
export default defineConfig({
  plugins: [react()],
  preview: { headers: securityHeaders },
})
