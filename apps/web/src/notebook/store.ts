import {
  parseBook,
  type Investigation,
} from "../../../../packages/contracts/notebook";

function connect(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("seawatch-notebook", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("investigations", { keyPath: "id" });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}
export async function library() {
  const db = await connect();
  try {
    const values = await new Promise<unknown[]>((resolve, reject) => {
      const r = db
        .transaction("investigations")
        .objectStore("investigations")
        .getAll();
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    return values
      .map(parseBook)
      .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));
  } finally {
    db.close();
  }
}
export class Conflict extends Error {}
export async function commit(
  book: Investigation,
  previous?: string,
  remove = false,
) {
  const value = parseBook(book);
  const db = await connect();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("investigations", "readwrite");
      const store = tx.objectStore("investigations");
      const read = store.get(value.id);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      read.onsuccess = () => {
        if (read.result?.modifiedAt !== previous) {
          reject(new Conflict());
          tx.abort();
          return;
        }
        if (remove) store.delete(value.id);
        else store.put(value);
      };
    });
  } finally {
    db.close();
  }
}
