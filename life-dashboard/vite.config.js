import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configuração do Vite: o plugin do React habilita JSX e Fast Refresh (hot reload).
export default defineConfig({
  plugins: [react()],
})
