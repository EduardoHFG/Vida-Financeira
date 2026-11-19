// Sons do site, gerados na hora pelo navegador (Web Audio): sem arquivos de áudio para baixar.
// - aviso: um "plim" de duas notas quando chega um aviso novo;
// - aba:   um toque bem baixinho e curto ao trocar de aba;
// - dinheiro: caixa registradora quando entra dinheiro (investimento, aporte, receita).
// Cada som pode ser desligado; a escolha fica só neste aparelho.
import { useSyncExternalStore } from 'react'

const KEYS = { alert: 'vida-financeira:som-avisos', tab: 'vida-financeira:som-abas', money: 'vida-financeira:som-dinheiro' }
const CHANGE = 'soundchange'

let context = null
let lastAlert = 0

function readEnabled(kind) {
  try {
    return localStorage.getItem(KEYS[kind]) !== 'off'
  } catch {
    return true
  }
}

export function setSoundEnabled(kind, enabled) {
  try {
    localStorage.setItem(KEYS[kind], enabled ? 'on' : 'off')
  } catch {
    // Sem armazenamento (aba anônima): vale só até recarregar.
  }
  window.dispatchEvent(new Event(CHANGE))
}

/** Se o som está ligado (atualiza a tela quando muda). */
export function useSoundEnabled(kind) {
  return useSyncExternalStore(
    (callback) => {
      window.addEventListener(CHANGE, callback)
      return () => window.removeEventListener(CHANGE, callback)
    },
    () => readEnabled(kind),
  )
}

/** O navegador só libera som depois do primeiro toque ou tecla na página. */
function audio() {
  if (!context) {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return null
    context = new Ctx()
  }
  if (context.state === 'suspended') context.resume().catch(() => {})
  return context
}

if (typeof window !== 'undefined') {
  const unlock = () => {
    audio()
    window.removeEventListener('pointerdown', unlock)
    window.removeEventListener('keydown', unlock)
  }
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)
}

/** Uma nota curta que some suavemente. */
function note(ctx, { freq, start, length, volume, type = 'sine' }) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(start)
  osc.stop(start + length + 0.05)
}

/** "Plim" de aviso: duas notas que sobem. Não repete se já tocou há menos de 2 segundos. */
export function playAlertSound() {
  if (!readEnabled('alert') || Date.now() - lastAlert < 2000) return
  const ctx = audio()
  if (!ctx || ctx.state !== 'running') return
  lastAlert = Date.now()
  const t = ctx.currentTime
  note(ctx, { freq: 880, start: t, length: 0.45, volume: 0.12 })
  note(ctx, { freq: 1760, start: t, length: 0.25, volume: 0.025 })
  note(ctx, { freq: 1318.5, start: t + 0.14, length: 0.7, volume: 0.12 })
  note(ctx, { freq: 2637, start: t + 0.14, length: 0.35, volume: 0.02 })
}

/**
 * "Ca-tchim" de caixa registradora: o estalo da gaveta abrindo e o sino brilhante logo depois.
 * Toca ao aplicar dinheiro num investimento, num aporte e ao registrar uma receita.
 */
export function playMoneySound() {
  if (!readEnabled('money')) return
  const ctx = audio()
  if (!ctx) return
  const t = ctx.currentTime + 0.01

  // "Ca": um estalo curto de ruído filtrado, como a gaveta destravando.
  const clickLength = Math.floor(ctx.sampleRate * 0.06)
  const buffer = ctx.createBuffer(1, clickLength, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < clickLength; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / clickLength) ** 3
  const noise = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const noiseGain = ctx.createGain()
  noise.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.value = 2400
  filter.Q.value = 1.2
  noiseGain.gain.value = 0.35
  noise.connect(filter).connect(noiseGain).connect(ctx.destination)
  noise.start(t)

  // "Tchim": sino com parciais metálicas (fora da série harmônica), que soam como moeda/campainha.
  const bell = t + 0.07
  for (const [ratio, volume, length] of [
    [1, 0.11, 0.9],
    [2.76, 0.05, 0.6],
    [5.4, 0.03, 0.4],
  ]) {
    note(ctx, { freq: 1568 * ratio, start: bell, length, volume })
    note(ctx, { freq: 2093 * ratio, start: bell + 0.09, length: length * 1.1, volume: volume * 0.9 })
  }
}

/** Toque bem baixinho e macio ao trocar de aba. */
export function playTabSound() {
  if (!readEnabled('tab')) return
  const ctx = audio()
  if (!ctx) return
  const t = ctx.currentTime + 0.005
  note(ctx, { freq: 620, start: t, length: 0.09, volume: 0.022, type: 'triangle' })
}
