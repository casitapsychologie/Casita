/* Utilidades compartidas de QA: leer y preparar los datos locales (IndexedDB). */
const DB = 'casita-life-os-data'
const LEGACY = 'casita-life-os:data:v1'

/** Lee todos los registros de IndexedDB agrupados por colección. */
async function readData(page) {
  return page.evaluate((name) => new Promise((resolve, reject) => {
    const req = indexedDB.open(name)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('records')) { db.close(); return resolve({}) }
      const all = db.transaction('records').objectStore('records').getAll()
      all.onsuccess = () => {
        const out = {}
        for (const r of all.result) (out[r.collection] ||= []).push(r.data)
        for (const k of Object.keys(out)) out[k].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
        db.close(); resolve(out)
      }
      all.onerror = () => reject(all.error)
    }
  }), DB)
}

/** Lee una tabla interna (outbox, meta, conflicts). */
async function readStore(page, store) {
  return page.evaluate(([name, store]) => new Promise((resolve, reject) => {
    const req = indexedDB.open(name)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      const all = db.transaction(store).objectStore(store).getAll()
      all.onsuccess = () => { db.close(); resolve(all.result) }
      all.onerror = () => reject(all.error)
    }
  }), [DB, store])
}

/** Guarda un registro tal cual (sin pasar por la app). */
async function putRecord(page, collection, record) {
  await page.evaluate(([name, collection, record]) => new Promise((resolve, reject) => {
    const req = indexedDB.open(name)
    req.onsuccess = () => {
      const db = req.result
      const tx = db.transaction('records', 'readwrite')
      tx.objectStore('records').put({ collection, id: record.id, updatedAt: record.updatedAt, data: record })
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onerror = () => reject(tx.error)
    }
    req.onerror = () => reject(req.error)
  }), [DB, collection, record])
}

/** Siembra datos con el formato antiguo (localStorage): la app los migra al recargar. */
async function seedLegacy(page, data) {
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [LEGACY, JSON.stringify(data)])
  await page.reload()
  await page.waitForTimeout(400)
}

/** Borra todos los datos locales. */
async function clearAll(page) {
  await page.evaluate((name) => new Promise((resolve) => {
    localStorage.clear()
    const req = indexedDB.open(name)
    req.onsuccess = () => {
      const db = req.result
      const stores = [...db.objectStoreNames]
      if (!stores.length) { db.close(); return resolve() }
      const tx = db.transaction(stores, 'readwrite')
      for (const s of stores) tx.objectStore(s).clear()
      tx.oncomplete = () => { db.close(); resolve() }
    }
    req.onerror = () => resolve()
  }), DB)
  await page.reload()
  await page.waitForTimeout(400)
}

module.exports = { readData, readStore, putRecord, seedLegacy, clearAll, DB, LEGACY }
