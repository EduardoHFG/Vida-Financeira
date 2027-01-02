/*
  Junta as mudanças feitas em dois aparelhos ao mesmo tempo (ex.: o celular sem internet e o site).
  Compara as duas versões com a última que os dois tinham em comum (`base`):
  - o que só um lado mudou, vale;
  - item novo de qualquer lado fica; item apagado some, a não ser que o outro lado tenha mexido nele;
  - se os dois mudaram a mesma informação do mesmo item, vale a deste aparelho (`mine`).
*/

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key)
/** Itens de lista são reconhecidos pelo id; os pontos do histórico do investimento, pela data. */
const idOf = (item) => (isObj(item) ? (item.id ?? item.date) : undefined)
const isItemList = (list) => list.every((item) => idOf(item) !== undefined)

/** Igualdade de dados. A ordem das chaves não importa (o banco pode trocá-la). */
export function same(a, b) {
  if (Object.is(a, b)) return true
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => same(v, b[i]))
  if (!isObj(a) || !isObj(b)) return false
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) => same(a[key], b[key]))
}

function mergeObjects(base, mine, theirs) {
  const from = isObj(base) ? base : {}
  const out = {}
  for (const key of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
    const value = merge(from[key], has(mine, key) ? mine[key] : undefined, has(theirs, key) ? theirs[key] : undefined)
    if (value !== undefined) out[key] = value
  }
  return out
}

function mergeItems(base, mine, theirs) {
  const index = (list) => new Map(list.map((item) => [idOf(item), item]))
  const [b, m, t] = [index(Array.isArray(base) ? base : []), index(mine), index(theirs)]
  const resolve = (id) => merge(b.get(id), m.get(id), t.get(id))

  // Mantém a ordem deste aparelho. Os itens que só existem do outro lado entram no começo ou no fim, como estavam lá.
  const before = []
  const after = []
  let metShared = false
  for (const id of t.keys()) {
    if (m.has(id)) metShared = true
    else (metShared ? after : before).push(id)
  }
  return [...before, ...m.keys(), ...after].map(resolve).filter((item) => item !== undefined)
}

/** Listas simples (dias concluídos, dias da semana): junta o que cada lado acrescentou e tirou. */
function mergeValues(base, mine, theirs) {
  const from = Array.isArray(base) ? base : []
  const kept = theirs.filter((v) => mine.includes(v) || !from.includes(v))
  const added = mine.filter((v) => !theirs.includes(v) && !from.includes(v))
  return [...new Set([...kept, ...added])].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
}

/** `undefined` quer dizer "não existe" (nunca existiu ou foi apagado). */
export function merge(base, mine, theirs) {
  if (same(mine, theirs) || same(theirs, base)) return mine
  if (same(mine, base)) return theirs
  // Apagado de um lado e alterado do outro: fica a versão alterada, para não perder nada.
  if (mine === undefined) return theirs
  if (theirs === undefined) return mine
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    return isItemList(mine) && isItemList(theirs) ? mergeItems(base, mine, theirs) : mergeValues(base, mine, theirs)
  }
  if (isObj(mine) && isObj(theirs)) return mergeObjects(base, mine, theirs)
  return mine
}
