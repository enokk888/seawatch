import { useEffect, useState } from "react";
import type { Bins } from "../../../packages/science";
import type { Row } from "../../../packages/contracts";

type Result = { rows: Row[]; grid: number; bins: Bins | null };
export function useCoverage(rows: Row[], grid: number, enabled: boolean) {
  const [result, setResult] = useState<Result>();
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const worker = new Worker(
      new URL("./coverage.worker.ts", import.meta.url),
      { type: "module" },
    );
    worker.onmessage = ({ data }: { data: Bins }) => {
      if (active) setResult({ rows, grid, bins: data });
    };
    worker.onerror = () => {
      if (active) setResult({ rows, grid, bins: null });
    };
    worker.postMessage({ rows, grid });
    return () => {
      active = false;
      worker.terminate();
    };
  }, [enabled, rows, grid]);
  return enabled && result?.rows === rows && result.grid === grid
    ? result.bins
    : undefined;
}
