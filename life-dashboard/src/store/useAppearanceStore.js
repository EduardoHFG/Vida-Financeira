import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_APPEARANCE, sanitizeAppearance } from '../utils/appearance'
import { mergeWith } from '../utils/sanitize'

/**
 * Aparência personalizada.
 * {
 *   photo: '' | 'data:image/jpeg;base64,...'   // foto de fundo (fica só neste aparelho)
 *   blur: 0–40, dim: 0–85                      // quanto a foto fica fosca e escurecida
 *   colors: { accent?, income?, expense?, invest? }        // '#rrggbb'; sem a chave = cor padrão
 *   charts: { [id]: { type?, colors?: { income?, ... } } } // tipo e cores de cada gráfico
 * }
 */
export const useAppearanceStore = create(
  persist(
    (set) => ({
      ...DEFAULT_APPEARANCE,

      setPhoto: (photo) => set({ photo }),
      setFrost: (values) => set(values), // { blur } ou { dim }

      setColor: (key, hex) =>
        set((s) => {
          const colors = { ...s.colors }
          if (hex) colors[key] = hex
          else delete colors[key]
          return { colors }
        }),

      setChartType: (id, type) => set((s) => ({ charts: { ...s.charts, [id]: { ...s.charts[id], type } } })),

      setChartColor: (id, key, hex) =>
        set((s) => {
          const colors = { ...s.charts[id]?.colors }
          if (hex) colors[key] = hex
          else delete colors[key]
          return { charts: { ...s.charts, [id]: { ...s.charts[id], colors } } }
        }),

      resetChart: (id) =>
        set((s) => {
          const charts = { ...s.charts }
          delete charts[id]
          return { charts }
        }),

      resetAll: () => set({ ...DEFAULT_APPEARANCE }),
    }),
    { name: 'life-dashboard:appearance', merge: mergeWith(sanitizeAppearance) },
  ),
)
