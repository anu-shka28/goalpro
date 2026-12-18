import { StoredFileMeta } from '../types';

const DB_NAME = 'goalpro-files';
const STORE_NAME = 'files';
export const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB cap

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function saveUploadedFile(file: File): Promise<StoredFileMeta> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`File exceeds 2 MB limit (${(file.size / 1024 / 1024).toFixed(2)} MB).`);
  }
  const base64 = await fileToBase64(file);
  const id = `file_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(base64, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // fallback to localStorage if IndexedDB blocked
    localStorage.setItem(`goalpro_file_${id}`, base64);
  }
  return {
    id,
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size,
    storageKey: id,
  };
}

export async function loadStoredFile(storageKey: string): Promise<string | null> {
  try {
    const db = await openDB();
    const res = await new Promise<string | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(storageKey);
      req.onsuccess = () => resolve(req.result as string | undefined);
      req.onerror = () => reject(req.error);
    });
    if (res) return res;
  } catch {
    // ignore
  }
  return localStorage.getItem(`goalpro_file_${storageKey}`);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
