import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import cjsDefault, { outdent as cjsNamed } from "../../lib/index.js";
import esmDefault, { outdent as esmNamed } from "../../lib-module/index.js";

const require = createRequire(import.meta.url);

describe("Module formats", () => {
  it("CommonJS build: require() returns the outdent function itself", () => {
    const required = require("../../lib/index.js");
    expect(typeof required).toBe("function");
    expect(required.default).toBe(required);
    expect(required.outdent).toBe(required);
    expect(required`
      hi
    `).toBe("hi");
  });

  it("CommonJS build: default and named imports from ESM", () => {
    expect(cjsDefault).toBe(cjsNamed);
    expect(cjsDefault`
      hi
    `).toBe("hi");
  });

  it("ES module build: default and named exports", () => {
    expect(esmDefault).toBe(esmNamed);
    expect(esmNamed`
      hi
    `).toBe("hi");
  });
});
