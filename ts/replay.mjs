import { createPond } from "./pond.ts";
import { createInterface } from "node:readline";
let p;
for await (const line of createInterface({ input: process.stdin })) {
  const [op, ...args] = JSON.parse(line);
  let result = null;
  if (op === "start") p = createPond(args[0]);
  else if (op === "reload")
    p = createPond(JSON.parse(JSON.stringify(p.save())));
  else result = p[op](...args);
  console.log(JSON.stringify([p.save(), result]));
}
