import { soundRelease } from "../packages/contracts/sound.ts";
import { readFileSync } from "node:fs";
import {
  observationGrids,
  gazetteer,
  lifeRegion,
  lifeManifest,
} from "../packages/contracts/life.ts";
const input = JSON.parse(readFileSync(0, "utf8"));
if (process.argv[2] === "manifest") lifeManifest.parse(input);
else if (process.argv[2] === "grids") observationGrids.parse(input);
else if (process.argv[2] === "places") gazetteer.parse(input);
else if (process.argv[2] === "sound") soundRelease.parse(input);
else lifeRegion.parse(input);
