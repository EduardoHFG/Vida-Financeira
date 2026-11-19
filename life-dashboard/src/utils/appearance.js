// Aparência personalizada: foto de fundo, cores do site e o tipo/cores de cada gráfico.

/** Gráficos que podem ser personalizados, com os tipos que fazem sentido para cada um. */
export const CHARTS = {
  finance: {
    label: 'Receitas x Despesas',
    types: ['bar', 'line', 'area', 'dots', 'pie'],
    colors: ['income', 'expense'],
    defaultType: 'bar',
  },
  investments: {
    label: 'Rendimento por investimento',
    types: ['bar', 'line', 'dots', 'pie'],
    colors: ['invest', 'expense'],
    defaultType: 'bar',
  },
  investmentDetail: {
    label: 'Evolução do investimento',
    types: ['area', 'line', 'bar', 'dots'],
    colors: ['invest'],
    defaultType: 'area',
  },
}

export const CHART_TYPE_LABELS = { bar: 'Barras', line: 'Linha', area: 'Área', dots: 'Pontos', pie: 'Pizza' }

/** Cores que a pessoa pode trocar (no site todo ou só num gráfico). */
export const COLOR_LABELS = {
  accent: 'Destaque (botões e marcações)',
  income: 'Receitas e ganhos',
  expense: 'Despesas e perdas',
  invest: 'Investimentos',
}

/** Sugestões rápidas de cor. */
export const SWATCHES = ['#ffd020', '#f97316', '#ef4444', '#ec4899', '#a855f7', '#6366f1', '#3b82f6', '#06b6d4', '#14b8a6', '#22c55e', '#84cc16', '#ffffff']

export const DEFAULT_APPEARANCE = { photo: '', blur: 16, dim: 35, colors: {}, charts: {} }

/** Foto de fundo: JPEG/WebP em base64, de até ~900 KB (nunca outro tipo de endereço). */
export const MAX_BACKGROUND_LENGTH = 900_000
export const isValidBackground = (v) =>
  v === '' || (typeof v === 'string' && v.length <= MAX_BACKGROUND_LENGTH && /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v))

export const isHexColor = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)

/** '#ffd020' -> '255 208 32' (o formato das variáveis de cor do CSS). */
export function hexToTriplet(hex) {
  const n = parseInt(hex.slice(1), 16)
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`
}

/** Texto preto ou branco, o que tiver mais contraste com a cor. */
export function onColor(hex) {
  const [r, g, b] = hexToTriplet(hex).split(' ').map((c) => {
    const s = Number(c) / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return luminance > 0.36 ? '0 0 0' : '255 255 255'
}

/** Tipo do gráfico escolhido (ou o padrão). */
export function chartType(charts, id) {
  const type = charts?.[id]?.type
  return CHARTS[id].types.includes(type) ? type : CHARTS[id].defaultType
}

/** Cores de um gráfico: as escolhidas para ele, senão as do site, senão as do tema (`base`). */
export function chartColors(base, siteColors, charts, id) {
  const out = { ...base }
  for (const key of ['income', 'expense', 'invest']) {
    const hex = (id && charts?.[id]?.colors?.[key]) || siteColors?.[key]
    if (isHexColor(hex)) out[key] = `rgb(${hexToTriplet(hex)})`
  }
  return out
}

/** Leitura segura (LocalStorage e nuvem): só o que é válido passa. */
export function sanitizeAppearance(saved) {
  const out = {}
  if (isValidBackground(saved.photo)) out.photo = saved.photo
  if (Number.isInteger(saved.blur) && saved.blur >= 0 && saved.blur <= 40) out.blur = saved.blur
  if (Number.isInteger(saved.dim) && saved.dim >= 0 && saved.dim <= 85) out.dim = saved.dim
  const cleanColors = (colors, allowed) =>
    Object.fromEntries(Object.entries(colors && typeof colors === 'object' ? colors : {}).filter(([k, v]) => allowed.includes(k) && isHexColor(v)))
  if (saved.colors && typeof saved.colors === 'object') out.colors = cleanColors(saved.colors, Object.keys(COLOR_LABELS))
  if (saved.charts && typeof saved.charts === 'object') {
    out.charts = {}
    for (const [id, chart] of Object.entries(CHARTS)) {
      const value = saved.charts[id]
      if (!value || typeof value !== 'object') continue
      const clean = {}
      if (chart.types.includes(value.type)) clean.type = value.type
      const colors = cleanColors(value.colors, chart.colors)
      if (Object.keys(colors).length) clean.colors = colors
      if (Object.keys(clean).length) out.charts[id] = clean
    }
  }
  return out
}
