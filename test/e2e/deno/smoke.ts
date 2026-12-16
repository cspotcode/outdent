// Runtime smoke test for Deno, run by `pnpm run test:e2e` (not by vitest).
// Exercises the local build the way Deno users consume the npm package.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import esmDefault, { outdent as esmNamed } from "../../../lib-module/index.js";

const sample = (od: typeof esmNamed) => od`
    Hello
      Deno
`;

// ES module build
assert.equal(esmDefault, esmNamed);
assert.equal(sample(esmNamed), "Hello\n  Deno");

// CommonJS build, via require()
const require = createRequire(import.meta.url);
const cjs = require("../../../lib/index.js");
assert.equal(typeof cjs, "function");
assert.equal(cjs.default, cjs);
assert.equal(cjs.outdent, cjs);
assert.equal(sample(cjs), "Hello\n  Deno");

console.log("deno smoke test: ok");
