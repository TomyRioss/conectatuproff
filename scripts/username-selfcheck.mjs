// Selfcheck de lib/username.ts. Uso: node scripts/username-selfcheck.mjs
import assert from "node:assert/strict";
import { normalizeUsername } from "../lib/username.ts";

const cases = [
  ["Tomás Ríos", "tomas_rios"],
  ["  tomas  rios ", "tomas_rios"],
  ["TOMAS_rios!!", "tomas_rios"],
  ["Tomas Rios", "tomas_rios"],
  ["ana_lopez", "ana_lopez"],
  ["Ana-López", "ana_lopez"],
  ["ñandú  Pérez", "nandu_perez"],
  ["__a__b__", "a_b"],
  ["!!!", ""],
  ["", ""],
  ["  ", ""],
  ["Juan 2024", "juan_2024"],
];

for (const [input, expected] of cases) {
  assert.equal(normalizeUsername(input), expected, `normalizeUsername(${JSON.stringify(input)})`);
}
// Idempotencia.
for (const [, expected] of cases) assert.equal(normalizeUsername(expected), expected);
console.log(`OK: ${cases.length} casos + idempotencia`);
