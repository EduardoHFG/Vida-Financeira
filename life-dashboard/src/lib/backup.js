// Baixar e restaurar todos os dados do app em um arquivo .json.
// Tudo acontece no navegador: o arquivo não passa por nenhum servidor.
import { toISODate } from '../utils/dates'
import { DOCS } from './cloudSync'

const APP = 'vida-financeira'
const MAX_FILE_SIZE = 10 * 1024 * 1024
const NOT_A_BACKUP = 'Este arquivo não é um backup do Vida Financeira.'

/** Junta os dados de todas as áreas em um único objeto. */
export function buildBackup() {
  const data = Object.fromEntries(DOCS.map((doc) => [doc.key, Object.fromEntries(doc.fields.map((field) => [field, doc.store.getState()[field]]))]))
  return { app: APP, version: 1, exportedAt: new Date().toISOString(), data }
}

/** Baixa o arquivo vida-financeira-AAAA-MM-DD.json. */
export function downloadBackup() {
  const blob = new Blob([JSON.stringify(buildBackup(), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `vida-financeira-${toISODate(new Date())}.json`
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Lê e confere o arquivo escolhido. Lança um Error com mensagem pronta para mostrar. */
export async function readBackup(file) {
  if (file.size > MAX_FILE_SIZE) throw new Error('O arquivo é grande demais para ser um backup.')
  let parsed
  try {
    parsed = JSON.parse(await file.text())
  } catch {
    throw new Error(NOT_A_BACKUP)
  }
  if (parsed?.app !== APP || !parsed.data || typeof parsed.data !== 'object') throw new Error(NOT_A_BACKUP)
  return parsed
}

/**
 * Substitui os dados atuais pelos do arquivo. Cada área passa pela mesma validação
 * do LocalStorage (itens inválidos são descartados). Com conta, a nuvem é atualizada sozinha.
 */
export function restoreBackup(backup) {
  for (const doc of DOCS) {
    const saved = backup.data[doc.key]
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) doc.store.setState(doc.sanitize(saved))
  }
}
