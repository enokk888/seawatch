import { useEffect, useState } from "react";
import type { Bins } from "../../../packages/science";
import type { Row } from "../../../packages/contracts";

type Result = { rows: Row[]; grid: number; bins: Bins | null };
export function useCoverage(rows: Row[], grid: number, enabled: boolean) {
  const [result, setResult] = useState<Result>();
  useEffect(() => {
    if (!enabled) {
      setResult(undefined);
      return;
    }
    let worker: Worker | undefined;
    let active = true;
    function finish(bins: Bins | null) {
      if (!active) return;
      active = false;
      clearTimeout(timer);
      worker?.terminate();
      setResult({ rows, grid, bins });
    }
    const timer = setTimeout(() => finish(null), 30000);
    try {
      worker = new Worker(new URL("./coverage.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.onmessage = ({ data }: { data: Bins }) =>
        finish(data instanceof Map ? data : null);
      worker.onerror = worker.onmessageerror = () => finish(null);
      worker.postMessage({ rows, grid });
    } catch {
      finish(null);
    }
    return () => {
      active = false;
      clearTimeout(timer);
      worker?.terminate();
    };
  }, [enabled, rows, grid]);
  return enabled && result?.rows === rows && result.grid === grid
    ? result.bins
    : undefined;
}
