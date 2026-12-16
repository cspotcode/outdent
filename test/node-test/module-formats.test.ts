import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { describe, it } from "node:test";
import cjsDefault, { outdent as cjsNamed } from "../../lib/index.js";
import esmDefault, { outdent as esmNamed } from "../../lib-module/index.js";

const require = createRequire(import.meta.url);

describe("Module formats", () => {
  it("CommonJS build: require() returns the outdent function itself", () => {
    const required = require("../../lib/index.js");
    assert.equal(typeof required, "function");
    assert.equal(required.default, required);
    assert.equal(required.outdent, required);
    assert.equal(
      required`
      hi
    `,
      "hi",
    );
  });

  it("CommonJS build: default and named imports from ESM", () => {
    assert.equal(cjsDefault, cjsNamed);
    assert.equal(
      cjsDefault`
      hi
    `,
      "hi",
    );
  });

  it("ES module build: default and named exports", () => {
    assert.equal(esmDefault, esmNamed);
    assert.equal(
      esmNamed`
      hi
    `,
      "hi",
    );
  });
});
