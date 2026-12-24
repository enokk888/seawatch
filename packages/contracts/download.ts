// Timeout covers the response body too. A stalled stream must not leave the map busy.
export async function download(
  path: string,
  options: { signal?: AbortSignal; pointer?: boolean; timeout?: number } = {},
) {
  const deadline = AbortSignal.timeout(
    options.timeout ?? (options.pointer ? 10000 : 30000),
  );
  const response = await fetch(path, {
    cache: options.pointer ? "no-store" : "no-cache",
    signal: options.signal
      ? AbortSignal.any([options.signal, deadline])
      : deadline,
  });
  if (!response.ok || response.status === 206 || !response.body)
    throw Error("Incomplete download");
  return response;
}
export async function verifiedBytes(
  path: string,
  signal?: AbortSignal,
  compressed = false,
) {
  const response = await download(path, { signal });
  const bytes = compressed
    ? await new Response(
        response.body?.pipeThrough(new DecompressionStream("gzip")),
      ).arrayBuffer()
    : await response.arrayBuffer();
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
  if (path.split("/").pop()?.split(".")[0] !== digest)
    throw Error("Damaged snapshot");
  return bytes;
}
