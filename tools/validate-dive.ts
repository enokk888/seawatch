import {readFileSync} from "node:fs"
import {water} from "../packages/contracts/dive.ts"
water.parse(JSON.parse(readFileSync(0,'utf8')))
