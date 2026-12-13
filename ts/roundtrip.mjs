import { createPond } from "./pond.ts";
import assert from "node:assert/strict";
const first = createPond(17),
  second = createPond(17);
const original = second.save();
first.command("wait 10");
assert.deepEqual(second.save(), original);
const snapshot = first.save();
const restored = createPond(JSON.parse(JSON.stringify(snapshot)));
snapshot.turn = -1;
assert.deepEqual(restored.save(), first.save());
assert.equal(restored.command("observe"), first.command("observe"));
assert.deepEqual(restored.save(), first.save());
for (const mode of ["export", "export lite"]) {
  const encoded = first.command(mode).split("\n").at(-1);
  const data = JSON.parse(Buffer.from(encoded, "base64").toString("utf8"));
  assert.equal(data.rng_state, first.save().rng_state);
  second.command("import_save " + encoded);
  assert.equal(second.save().turn, first.save().turn);
  if (mode === "export") assert.deepEqual(second.save(), first.save());
}
console.log("OK isolation, JSON and command saves");
