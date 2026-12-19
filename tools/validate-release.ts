import { readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { releaseV2 } from "../packages/contracts/index.ts";
if (process.argv[2] === "--schema") {
  writeFileSync(
    "packages/contracts/release-v2.schema.json",
    JSON.stringify(
      z.toJSONSchema(releaseV2, { target: "draft-2020-12" }),
      null,
      2,
    ) + "\n",
  );
} else {
  releaseV2.parse(JSON.parse(readFileSync(0, "utf8")));
}
