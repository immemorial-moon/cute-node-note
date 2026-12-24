const DB_NAME = 'note-app-images'
const DB_VERSION = 1
const STORE = 'images'

let dbPromise = null

function openDB() {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

function tx(db, mode) {
  return db.transaction(STORE, mode).objectStore(STORE)
}

export async function saveImage(file) {
  const db = await openDB()
  const id = crypto.randomUUID()
  const blob = file instanceof Blob ? file : new Blob([file])
  await new Promise((resolve, reject) => {
    const req = tx(db, 'readwrite').put({ id, blob, name: file.name || '', type: file.type || '' })
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
  return `idb://${id}`
}

export async function resolveImage(ref) {
  if (!ref) return ''
  if (!ref.startsWith('idb://')) return ref // 外链、相对路径原样返回
  const id = ref.slice(6)
  const db = await openDB()
  const record = await new Promise((resolve, reject) => {
    const req = tx(db, 'readonly').get(id)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  if (!record?.blob) return ''
  return URL.createObjectURL(record.blob)
}

export async function removeImage(ref) {
  if (!ref?.startsWith('idb://')) return
  const id = ref.slice(6)
  const db = await openDB()
  await new Promise((resolve, reject) => {
    const req = tx(db, 'readwrite').delete(id)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}