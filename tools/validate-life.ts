import { readFileSync } from "node:fs";
import {
  gazetteer,
  lifeRegion,
  lifeManifest,
} from "../packages/contracts/life.ts";
const input = JSON.parse(readFileSync(0, "utf8"));
if (process.argv[2] === "manifest") lifeManifest.parse(input);
else if (process.argv[2] === "places") gazetteer.parse(input);
else lifeRegion.parse(input);
