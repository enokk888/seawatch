import { aggregate } from "../../../packages/science";
import type { Row } from "../../../packages/contracts";
self.onmessage = ({ data }: { data: { rows: Row[]; grid: number } }) => {
  self.postMessage(aggregate(data.rows, data.grid));
};
