import assert from 'node:assert/strict'
import { test } from 'node:test'
import { create } from 'zustand'
import { merge, same } from './merge.js'
import { createSync } from './syncEngine.js'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const clone = (v) => JSON.parse(JSON.stringify(v))

/** Nuvem de mentira, com a mesma regra do banco: só grava se a versão for a esperada. */
function fakeCloud(initial = {}) {
  let clock = 0
  const rows = {}
  const write = (key, data) => (rows[key] = { data: clone(data), updated_at: `v${++clock}` }).updated_at
  Object.entries(initial).forEach(([key, data]) => write(key, data))
  return {
    rows,
    write,
    remote: {
      list: async () => Object.entries(rows).map(([key, row]) => ({ key, ...clone(row) })),
      get: async (key) => (rows[key] ? clone(rows[key]) : null),
      send: async (key, data, seen) => ((rows[key]?.updated_at ?? null) === seen ? write(key, data) : null),
    },
  }
}

/** Um aparelho: o disco (`disk`, `saved`) continua o mesmo quando o app é fechado e aberto. */
function device(cloud) {
  const disk = new Map()
  const self = {
    online: true,
    status: '',
    saved: { items: [], name: '' },
    open(linked = true) {
      const store = create(() => clone(self.saved))
      store.subscribe((state) => (self.saved = clone(state)))
      const doc = { key: 'tasks', store, fields: ['items', 'name'], sanitize: (data) => data }
      const guard = (fn) => async (...args) => {
        if (!self.online) throw new Error('sem rede')
        return fn(...args)
      }
      self.engine = createSync({
        docs: [doc],
        remote: { list: guard(cloud.remote.list), get: guard(cloud.remote.get), send: guard(cloud.remote.send), ...self.override },
        storage: { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v) },
        isOnline: () => self.online,
        onStatus: (status) => (self.status = status),
        saveDelay: 1,
        retryDelay: 5,
      })
      self.store = store
      return self.engine.start(linked)
    },
    close: () => self.engine.stop(),
    add: (id) => self.store.setState((s) => ({ items: [{ id }, ...s.items] })),
    ids: () => self.store.getState().items.map((i) => i.id).sort().join(),
  }
  return self
}
const ids = (cloud) => cloud.rows.tasks.data.items.map((i) => i.id).sort().join()

test('mudança feita sem internet sobrevive a fechar o app e é enviada depois', async () => {
  const cloud = fakeCloud({ tasks: { items: [{ id: 'a' }], name: '' } })
  const phone = device(cloud)
  await phone.open()
  phone.online = false
  phone.add('offline')
  await wait(10)
  phone.close()

  await phone.open() // abre de novo, ainda sem internet, e mexe em mais uma coisa
  phone.add('offline2')
  await wait(10)
  assert.equal(phone.status, 'offline')
  assert.equal(ids(cloud), 'a')
  phone.close()

  phone.online = true
  await phone.open()
  assert.equal(ids(cloud), 'a,offline,offline2')
  assert.equal(phone.ids(), 'a,offline,offline2')
  assert.equal(phone.status, 'saved')
  phone.close()
})

test('mudanças no celular sem internet e no site ao mesmo tempo: ficam as duas', async () => {
  const cloud = fakeCloud({ tasks: { items: [{ id: 'a' }, { id: 'b' }], name: '' } })
  const phone = device(cloud)
  const site = device(cloud)
  await phone.open()
  await site.open()
  phone.online = false
  phone.add('celular')
  site.store.setState({ items: [{ id: 'site' }, { id: 'b' }] }) // criou um e apagou o "a"
  await wait(10)
  phone.online = true
  await phone.engine.sync()
  assert.equal(ids(cloud), 'b,celular,site')
  await site.engine.sync()
  assert.equal(site.ids(), 'b,celular,site')
  phone.close()
  site.close()
})

test('dois aparelhos com internet: quem salva por último não apaga o que o outro salvou', async () => {
  const cloud = fakeCloud({ tasks: { items: [], name: '' } })
  const one = device(cloud)
  const two = device(cloud)
  await one.open()
  await two.open()
  one.add('um')
  await wait(10)
  two.add('dois') // ainda não viu o "um"
  await wait(10)
  assert.equal(ids(cloud), 'dois,um')
  one.close()
  two.close()
})

test('mudança feita enquanto o envio está no caminho também é enviada', async () => {
  const cloud = fakeCloud({ tasks: { items: [], name: '' } })
  const phone = device(cloud)
  phone.override = {
    send: async (...args) => {
      await wait(15)
      return cloud.remote.send(...args)
    },
  }
  await phone.open()
  phone.add('1')
  await wait(8)
  phone.add('2')
  await wait(60)
  assert.equal(ids(cloud), '1,2')
  assert.equal(phone.engine.hasPending(), false)
  phone.close()
})

test('servidor fora do ar: avisa o erro, guarda e tenta de novo sozinho', async () => {
  const cloud = fakeCloud({ tasks: { items: [], name: '' } })
  const phone = device(cloud)
  let down = false
  phone.override = {
    send: async (...args) => {
      if (down) throw new Error('503')
      return cloud.remote.send(...args)
    },
  }
  await phone.open()
  down = true
  phone.add('x')
  await wait(8)
  assert.equal(phone.engine.hasPending(), true)
  down = false
  await wait(40)
  assert.equal(ids(cloud), 'x')
  assert.equal(phone.status, 'saved')
  phone.close()
})

test('sem mudança local, a versão da nuvem vale', async () => {
  const cloud = fakeCloud({ tasks: { items: [{ id: 'nuvem' }], name: 'Edu' } })
  const phone = device(cloud)
  phone.saved = { items: [{ id: 'antigo' }], name: '' }
  await phone.open()
  assert.equal(phone.ids(), 'nuvem')
  assert.equal(phone.store.getState().name, 'Edu')
  phone.close()
})

test('conta nova: os dados do aparelho sobem', async () => {
  const cloud = fakeCloud()
  const phone = device(cloud)
  phone.saved = { items: [{ id: 'local' }], name: '' }
  await phone.open(false)
  assert.equal(ids(cloud), 'local')
  phone.close()
})

test('junta campos do mesmo item, check-ins de dias diferentes e listas de dias', () => {
  const base = [{ id: 't', title: 'Treino', completions: { '2027-01-01': true }, days: [1, 3] }]
  const mine = [{ id: 't', title: 'Treino A', completions: { '2027-01-01': true, '2027-01-02': true }, days: [1, 3, 5] }]
  const theirs = [{ id: 't', title: 'Treino', completions: { '2027-01-03': true }, days: [3] }]
  assert.deepEqual(merge(base, mine, theirs), [{ id: 't', title: 'Treino A', completions: { '2027-01-02': true, '2027-01-03': true }, days: [3, 5] }])
})

test('apagado de um lado e alterado do outro: o item fica', () => {
  const base = [{ id: 'a', v: 1 }, { id: 'b', v: 1 }]
  assert.deepEqual(merge(base, [{ id: 'b', v: 1 }], [{ id: 'a', v: 2 }, { id: 'b', v: 1 }]), [{ id: 'a', v: 2 }, { id: 'b', v: 1 }])
  assert.deepEqual(merge(base, [{ id: 'a', v: 3 }, { id: 'b', v: 1 }], [{ id: 'b', v: 1 }]), [{ id: 'a', v: 3 }, { id: 'b', v: 1 }])
  assert.deepEqual(merge(base, [{ id: 'b', v: 1 }], [{ id: 'a', v: 1 }, { id: 'b', v: 9 }]), [{ id: 'b', v: 9 }])
})

test('o histórico do investimento é juntado por data', () => {
  const p = (date, current) => ({ date, invested: 10, current })
  const out = merge([{ id: 'i', history: [p('2027-01-01', 1)] }], [{ id: 'i', history: [p('2027-01-01', 1), p('2027-01-03', 3)] }], [{ id: 'i', history: [p('2027-01-01', 1), p('2027-01-02', 2)] }])
  assert.deepEqual(out[0].history.map((h) => h.date).sort(), ['2027-01-01', '2027-01-02', '2027-01-03'])
})

test('a ordem das chaves trocada pelo banco não conta como mudança', () => {
  assert.equal(same({ a: 1, b: [{ c: 2, d: 3 }] }, { b: [{ d: 3, c: 2 }], a: 1 }), true)
  assert.equal(same({ a: 1 }, { a: 1, b: undefined }), true)
  assert.equal(same([1, 2], [2, 1]), false)
})
