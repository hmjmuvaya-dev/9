import { authFetch } from './firebase';
import type { MvpCatalog, MvpOutlet, OfflineOrderPayload, OfflineQueueItem } from '../types/mvp';

const DB_NAME = 'fnb_coffee_bos_pos_v1';
const DB_VERSION = 1;
const STORE_CACHE = 'catalog_cache';
const STORE_QUEUE = 'offline_orders';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia pada peramban ini.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CACHE)) {
        db.createObjectStore(STORE_CACHE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        db.createObjectStore(STORE_QUEUE, { keyPath: 'clientUuid' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB.'));
  });
}

export async function cachePosSnapshot(
  catalog: MvpCatalog,
  outlets: MvpOutlet[]
): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CACHE, 'readwrite');
      const store = tx.objectStore(STORE_CACHE);
      store.put({ key: 'catalog', value: catalog, updatedAt: new Date().toISOString() });
      store.put({ key: 'outlets', value: outlets, updatedAt: new Date().toISOString() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Non-fatal if browser blocks IndexedDB in restricted contexts
  }
}

export async function readCachedCatalog(): Promise<MvpCatalog | null> {
  try {
    const db = await openDb();
    const res = await new Promise<MvpCatalog | null>((resolve) => {
      const tx = db.transaction(STORE_CACHE, 'readonly');
      const req = tx.objectStore(STORE_CACHE).get('catalog');
      req.onsuccess = () => resolve(req.result?.value ?? null);
      req.onerror = () => resolve(null);
    });
    db.close();
    return res;
  } catch {
    return null;
  }
}

export async function enqueueOfflineOrder(payload: OfflineOrderPayload): Promise<OfflineQueueItem> {
  const item: OfflineQueueItem = {
    clientUuid: payload.clientUuid,
    status: 'pending',
    createdAt: payload.clientCreatedAt,
    lastError: null,
    orderNumber: null,
    conflicts: [],
    attempts: 0,
    payload,
  };
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    tx.objectStore(STORE_QUEUE).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  return item;
}

export async function listOfflineOrders(): Promise<OfflineQueueItem[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<OfflineQueueItem[]>((resolve) => {
      const tx = db.transaction(STORE_QUEUE, 'readonly');
      const req = tx.objectStore(STORE_QUEUE).getAll();
      req.onsuccess = () => resolve((req.result as OfflineQueueItem[]) || []);
      req.onerror = () => resolve([]);
    });
    db.close();
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

async function updateOfflineItem(item: OfflineQueueItem): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    tx.objectStore(STORE_QUEUE).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function removeSyncedOfflineOrder(clientUuid: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    tx.objectStore(STORE_QUEUE).delete(clientUuid);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export interface SyncRunSummary {
  attempted: number;
  synced: number;
  failed: number;
  conflicts: number;
}

export async function syncPendingOfflineOrders(): Promise<SyncRunSummary> {
  const all = await listOfflineOrders();
  const toSync = all.filter((item) => item.status === 'pending' || item.status === 'failed');
  if (toSync.length === 0) {
    return { attempted: 0, synced: 0, failed: 0, conflicts: 0 };
  }

  const batch = toSync.slice(0, 50).map((item) => {
    const { displaySummary: _omit, ...apiOrder } = item.payload;
    void _omit;
    return apiOrder;
  });

  const resp = await authFetch('/api/orders/sync', {
    method: 'POST',
    body: JSON.stringify({ orders: batch }),
  });

  if (!resp.ok) {
    const errBody = await resp.json().catch(() => ({}));
    const msg = errBody.error || 'Gagal terhubung ke server untuk sinkronisasi.';
    for (const item of toSync.slice(0, 50)) {
      await updateOfflineItem({
        ...item,
        status: 'failed',
        attempts: item.attempts + 1,
        lastError: msg,
      });
    }
    return { attempted: batch.length, synced: 0, failed: batch.length, conflicts: 0 };
  }

  const data = (await resp.json()) as {
    results: {
      clientUuid: string;
      ok: boolean;
      orderNumber?: string;
      conflicts?: string[];
      error?: string;
    }[];
  };

  let synced = 0;
  let failed = 0;
  let conflicts = 0;

  for (const r of data.results || []) {
    const original = toSync.find((i) => i.clientUuid === r.clientUuid);
    if (!original) continue;
    if (r.ok) {
      synced += 1;
      if (r.conflicts && r.conflicts.length > 0) conflicts += 1;
      await updateOfflineItem({
        ...original,
        status: 'synced',
        attempts: original.attempts + 1,
        orderNumber: r.orderNumber || null,
        conflicts: r.conflicts || [],
        lastError: null,
      });
    } else {
      failed += 1;
      await updateOfflineItem({
        ...original,
        status: 'failed',
        attempts: original.attempts + 1,
        lastError: r.error || 'Sinkronisasi ditolak server.',
      });
    }
  }

  return { attempted: batch.length, synced, failed, conflicts };
}
