import type { EvidenceNote } from "../../../../packages/science/evidence";
import { crop, type Framing } from "../../../../packages/science/framing";
import type { Moment } from "../../../../packages/science/moments";

export type Capture = {
  canvas: HTMLCanvasElement;
  scene: string;
  evidence?: EvidenceNote;
  subject?: string;
  light: string;
  moment?: Moment;
  preview?: boolean;
};
export type Shutter = { current: (() => Capture) | null };
export type Photo = Omit<Capture, "canvas"> & {
  id: string;
  chapter?: string;
  date: number;
  caption: string;
  star: boolean;
  image: Blob;
  synthetic: boolean;
  revision: string;
  width: number;
  height: number;
  version: number;
};

// Copy synchronously while the WebGL drawing buffer is valid. Keeping the
// drawing buffer alive for the entire swim would cost memory on every frame.
export function copyFrame(canvas: HTMLCanvasElement) {
  const image = document.createElement("canvas");
  image.width = canvas.width;
  image.height = canvas.height;
  const ctx = image.getContext("2d");
  if (!ctx || !image.width || !image.height) throw Error();
  ctx.drawImage(canvas, 0, 0);
  return image;
}

export function printFrame(
  canvas: HTMLCanvasElement,
  source: HTMLCanvasElement,
  frame: Framing,
  synthetic: boolean,
  evidence?: EvidenceNote,
) {
  const area = crop(source.width, source.height, frame);
  canvas.width = area.width;
  canvas.height = area.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error();
  ctx.drawImage(
    source,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    area.width,
    area.height,
  );
  const unit = Math.min(
    area.width / 24,
    area.height / 12,
    Math.max(11, area.width / 65),
  );
  const gradient = ctx.createLinearGradient(
    0,
    area.height - unit * 4,
    0,
    area.height,
  );
  gradient.addColorStop(0, "#00142500");
  gradient.addColorStop(1, "#001425c9");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, area.height - unit * 4, area.width, unit * 4);
  ctx.fillStyle = "#eafaff";
  ctx.font = `600 ${unit}px sans-serif`;
  if (evidence)
    ctx.fillText(
      [
        evidence.origin,
        evidence.date,
        evidence.depth,
        evidence.record?.startsWith("Row #") ? evidence.record : undefined,
      ]
        .filter(Boolean)
        .join(" · "),
      unit,
      area.height - 2.4 * unit,
      area.width - 2 * unit,
    );
  ctx.fillText(
    synthetic ? "SeaWatch  ·  Synthetic demo" : "SeaWatch  ·  Illustration",
    unit,
    area.height - unit,
    area.width - 2 * unit,
  );
}

export function jpeg(canvas: HTMLCanvasElement, locked = false) {
  // Usually toBlob finishes quickly. If its callback stalls, try an independent
  // encoder once. Only the first result can reach the album transaction.
  return new Promise<Blob>((resolve, reject) => {
    const type = "image/jpeg",
      quality = 0.95;
    let timer: number | undefined;
    canvas.toBlob(
      (blob) => {
        clearTimeout(timer);
        if (blob) resolve(blob);
        else reject(Error("JPEG unavailable"));
      },
      type,
      quality,
    );
    if (
      !locked ||
      typeof OffscreenCanvas === "undefined" ||
      !OffscreenCanvas.prototype.convertToBlob
    )
      return;
    timer = window.setTimeout(async () => {
      try {
        const copy = new OffscreenCanvas(canvas.width, canvas.height);
        const context = copy.getContext("2d");
        if (!context) throw Error("No photo canvas");
        context.drawImage(canvas, 0, 0);
        resolve(await copy.convertToBlob({ type, quality }));
      } catch (error) {
        reject(error);
      }
    }, 1500);
  });
}

function connect() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("seawatch-photos", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("photos", { keyPath: "id" });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}
export async function album() {
  const db = await connect();
  try {
    return await new Promise<Photo[]>((resolve, reject) => {
      const request = db.transaction("photos").objectStore("photos").getAll();
      request.onsuccess = () =>
        resolve(request.result.sort((a, b) => b.date - a.date));
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}
export class Changed extends Error {}
export async function storePhoto(photo: Photo, remove = false) {
  const db = await connect();
  try {
    return await new Promise<Photo>((resolve, reject) => {
      const tx = db.transaction("photos", "readwrite");
      const store = tx.objectStore("photos");
      const previous = store.get(photo.id);
      const next = { ...photo, version: photo.version + 1 };
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => resolve(next);
      previous.onsuccess = () => {
        if ((previous.result?.version ?? 0) !== photo.version) {
          reject(new Changed());
          tx.abort();
          return;
        }
        if (remove) store.delete(photo.id);
        else store.put(next);
      };
    });
  } finally {
    db.close();
  }
}
