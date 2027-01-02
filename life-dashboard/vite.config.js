import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Os cabeçalhos de segurança ficam em vercel.json (fonte única).
// O `vite preview` usa os mesmos, para testar a CSP localmente antes de publicar.
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'))
const securityHeaders = Object.fromEntries(vercel.headers[0].headers.map(({ key, value }) => [key, value]))

/** Depois do build, escreve no sw.js a lista de arquivos que o app precisa para abrir sem internet. */
function offlineFiles() {
  let outDir
  return {
    name: 'offline-files',
    apply: 'build',
    configResolved: (config) => {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const swPath = join(outDir, 'sw.js')
      const sw = readFileSync(swPath, 'utf8')
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name).slice(outDir.length).replaceAll('\\', '/'))
        .filter((path) => path !== '/sw.js' && path !== '/index.html' && !path.startsWith('/.') && !path.endsWith('.apk'))
        .sort()
      const hash = createHash('sha256').update(sw)
      for (const path of ['/index.html', ...files]) hash.update(path).update(readFileSync(join(outDir, path)))
      const filled = sw
        .replace("const VERSION = ''", `const VERSION = '${hash.digest('hex').slice(0, 12)}'`)
        .replace('const FILES = []', `const FILES = ${JSON.stringify(['/', ...files])}`)
      if (!filled.includes('const FILES = ["/"')) throw new Error('sw.js mudou: não achei onde escrever a lista de arquivos.')
      writeFileSync(swPath, filled)
    },
  }
}

// Configuração do Vite: o plugin do React habilita JSX e Fast Refresh (hot reload).
export default defineConfig({
  plugins: [react(), offlineFiles()],
  preview: { headers: securityHeaders },
})
