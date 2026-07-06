/* ============================================================
   ALMAPROMPT STUDIO — DATA LAYER (IndexedDB)
   Single "prompts" store covers history + favorites (isFavorite flag).
   Schema is versioned so future stores can be added via migrations
   without breaking existing user data.
   ============================================================ */

const AlmaDB = (() => {
  const DB_NAME = "almaprompt-studio";
  const DB_VERSION = 1;
  const STORE = "prompts";

  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = (event) => {
        const db = req.result;
        // v1: base schema
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: "id" });
          store.createIndex("byCreatedAt", "createdAt", { unique: false });
          store.createIndex("byFavorite", "isFavorite", { unique: false });
        }
      };

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  function tx(storeName, mode) {
    return open().then(db => db.transaction(storeName, mode).objectStore(storeName));
  }

  function uid() {
    return "p_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  async function create(record) {
    const store = await tx(STORE, "readwrite");
    const entry = {
      id: uid(),
      createdAt: new Date().toISOString(),
      isFavorite: false,
      ...record
    };
    return new Promise((resolve, reject) => {
      const req = store.add(entry);
      req.onsuccess = () => resolve(entry);
      req.onerror = () => reject(req.error);
    });
  }

  async function getAll() {
    const store = await tx(STORE, "readonly");
    return new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      req.onerror = () => reject(req.error);
    });
  }

  async function update(id, patch) {
    const store = await tx(STORE, "readwrite");
    return new Promise((resolve, reject) => {
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const existing = getReq.result;
        if (!existing) return reject(new Error("Prompt no encontrado"));
        const updated = { ...existing, ...patch };
        const putReq = store.put(updated);
        putReq.onsuccess = () => resolve(updated);
        putReq.onerror = () => reject(putReq.error);
      };
      getReq.onerror = () => reject(getReq.error);
    });
  }

  async function remove(id) {
    const store = await tx(STORE, "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async function exportAll() {
    const all = await getAll();
    return {
      app: "almaprompt-studio",
      version: DB_VERSION,
      exportedAt: new Date().toISOString(),
      prompts: all
    };
  }

  async function importAll(data) {
    if (!data || !Array.isArray(data.prompts)) {
      throw new Error("Formato de archivo no válido");
    }
    const store = await tx(STORE, "readwrite");
    let imported = 0;
    for (const record of data.prompts) {
      const entry = { ...record, id: record.id || uid() };
      await new Promise((resolve, reject) => {
        const req = store.put(entry);
        req.onsuccess = () => { imported++; resolve(); };
        req.onerror = () => reject(req.error);
      });
    }
    return imported;
  }

  return { create, getAll, update, remove, exportAll, importAll };
})();
