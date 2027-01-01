/**
 * Tamanho da letra de um número grande: o maior possível sem sair do cartão.
 * Quanto mais algarismos, menor a letra. O elemento de fora precisa de `[container-type:inline-size]`.
 */
export const fitNumber = (text, max = '4.5rem') => ({ fontSize: `min(${max}, calc(165cqi / ${Math.max(text.length, 1)}))` })
