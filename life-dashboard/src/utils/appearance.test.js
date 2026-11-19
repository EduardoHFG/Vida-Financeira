// Testes da aparência personalizada. Rode com: npm test
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chartColors, chartType, hexToTriplet, onColor, sanitizeAppearance } from './appearance.js'

test('a leitura dos dados só aceita foto, cores e gráficos válidos', () => {
  const clean = sanitizeAppearance({
    photo: 'javascript:alert(1)',
    blur: 99,
    dim: 30,
    colors: { accent: '#FF0000', income: 'red', hacker: '#000000' },
    charts: { finance: { type: 'pie', colors: { income: '#00ff00', invest: '#123456' } }, investmentDetail: { type: 'pie' }, outro: { type: 'bar' } },
  })
  assert.deepEqual(clean, { dim: 30, colors: { accent: '#FF0000' }, charts: { finance: { type: 'pie', colors: { income: '#00ff00' } } } })
  assert.equal(sanitizeAppearance({ photo: 'data:image/jpeg;base64,AAAA' }).photo, 'data:image/jpeg;base64,AAAA')
  assert.equal(sanitizeAppearance({ photo: 'data:image/svg+xml;base64,AAAA' }).photo, undefined)
})

test('tipo do gráfico cai no padrão quando não serve para aquele gráfico', () => {
  assert.equal(chartType({}, 'finance'), 'bar')
  assert.equal(chartType({ investmentDetail: { type: 'pie' } }, 'investmentDetail'), 'area')
  assert.equal(chartType({ investments: { type: 'pie' } }, 'investments'), 'pie')
})

test('cor do gráfico vence a do site, que vence a do tema', () => {
  const base = { income: 'tema', expense: 'tema', invest: 'tema' }
  const out = chartColors(base, { income: '#000001', invest: '#000003' }, { finance: { colors: { income: '#0000ff' } } }, 'finance')
  assert.deepEqual(out, { income: 'rgb(0 0 255)', expense: 'tema', invest: 'rgb(0 0 3)' })
  assert.equal(hexToTriplet('#ffd020'), '255 208 32')
  assert.equal(onColor('#ffd020'), '0 0 0')
  assert.equal(onColor('#1e3a8a'), '255 255 255')
})
