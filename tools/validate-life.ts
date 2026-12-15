import { readFileSync } from "node:fs";
import { lifeRegion, lifeManifest } from "../packages/contracts/life.ts";
const input = JSON.parse(readFileSync(0, "utf8"));
if (process.argv[2] === "manifest") lifeManifest.parse(input);
else lifeRegion.parse(input);
