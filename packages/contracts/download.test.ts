import { afterEach, expect, it, vi } from "vitest";
import { download, verifiedBytes } from "./download";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
afterEach(() => {
  vi.unstubAllGlobals();
});
const data = "survey";
const hash = createHash("sha256").update(data).digest("hex");
it("checks stored or inflated bytes against their own release ID", async () => {
  vi.stubGlobal(
    "fetch",
    async () => new Response(new Uint8Array(gzipSync(data))),
  );
  expect(
    new TextDecoder().decode(
      await verifiedBytes(`/${hash}.bin`, undefined, true),
    ),
  ).toBe(data);
  await expect(verifiedBytes(`/${hash}.bin`)).rejects.toThrow("Damaged");
});
it("rejects partial data and error pages even if their body matches", async () => {
  for (const status of [206, 404, 503]) {
    vi.stubGlobal("fetch", async () => new Response(data, { status }));
    await expect(verifiedBytes(`/${hash}.json`)).rejects.toThrow("Incomplete");
  }
});
it("cancels stalled requests and respects a caller abort", async () => {
  vi.stubGlobal(
    "fetch",
    (_url: string, { signal }: { signal: AbortSignal }) =>
      new Promise((_, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason));
      }),
  );
  const controller = new AbortController();
  const waiting = download("/asset", { signal: controller.signal });
  controller.abort();
  await expect(waiting).rejects.toMatchObject({ name: "AbortError" });
  await expect(download("/latest.json", { timeout: 5 })).rejects.toMatchObject({
    name: "TimeoutError",
  });
});
